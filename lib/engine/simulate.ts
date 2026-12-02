import { arrivalRate, splitArrivals } from "./arrivals";
import { screenBots } from "./bots";
import { allocate } from "./inventory";
import { resolveDue } from "./payments";
import { admit, queueLength, weightedP95 } from "./queue";
import { drawCount, mulberry32 } from "./rng";
import type {
  Config,
  LogEntry,
  Metrics,
  ReservationBucket,
  RunState,
  Severity,
  Tick,
  WaitSample,
} from "./types";
import { MODEL } from "./types";

export function initialState(config: Config): RunState {
  return {
    t: 0,
    rngState: config.seed >>> 0,
    arrivalCarry: 0,
    ticketCarry: 0,
    queue: [],
    shadowQueue: 0,
    reservations: [],
    stockRemaining: config.stock,
    reservedTickets: 0,
    soldTickets: 0,
    soldOrders: 0,
    oversold: 0,
    revenue: 0,
    humansServed: 0,
    admittedTotal: 0,
    botsPassed: 0,
    botsBlocked: 0,
    paymentsFailed: 0,
    paymentsRecovered: 0,
    doubleSubmits: 0,
    doubleSubmitsDeduped: 0,
    holdsExpired: 0,
    resaleList: 0,
    errorsTotal: 0,
    waitSamples: [],
    p95Wait: 0,
    series: [],
    log: [
      {
        t: 0,
        severity: "info",
        text: `On-sale armat: ${config.audience} de oameni pe ${config.stock} bilete, capacitate ${config.capacity} comenzi/s.`,
      },
    ],
    finished: false,
  };
}

/**
 * Un pas de o secunda. Functie pura: nicio citire de ceas, nicio sursa de
 * aleator in afara seed-ului din stare, nicio mutatie peste starea primita.
 * Acelasi seed plus acelasi config dau exact aceeasi stare.
 */
export function step(state: RunState, config: Config): RunState {
  const t = state.t;
  const rng = mulberry32(state.rngState);
  const guards = config.protections;
  const log: LogEntry[] = [];
  const addLog = (severity: Severity, text: string) => {
    log.push({ t, severity, text });
  };

  // 1. Sosiri, concentrate in fata valului.
  const rate = arrivalRate(t, config);
  const arrivals = splitArrivals(rate, state.arrivalCarry, config.botShare);
  const requests = arrivals.humans + arrivals.bots;

  // 2. Scoring anti-bot. Botii prinsi intra in shadow queue.
  const verdict = screenBots(arrivals.bots, guards.antiBot, rng);
  const shadowQueue = state.shadowQueue + verdict.blocked;
  const botsBlocked = state.botsBlocked + verdict.blocked;
  const botsPassed = state.botsPassed + verdict.passed;

  // 3. Intrarea in sala de asteptare.
  let queue = state.queue;
  if (arrivals.humans + verdict.passed > 0) {
    queue = [
      ...queue,
      { arrivedAt: t, humans: arrivals.humans, bots: verdict.passed },
    ];
  }
  const demand = queueLength(queue);

  // 4. Admisie in ritm.
  const served = admit(queue, t, config.capacity, guards.fairQueue, guards.antiBot);
  queue = served.queue;

  // 5. Erori. Cu coada corecta nu exista; fara ea, suprasarcina devine 5xx.
  let errors = 0;
  if (!guards.fairQueue) {
    const over = Math.max(0, demand - config.capacity);
    errors = Math.min(over, Math.round(config.capacity * MODEL.errorCapFactor));
  }

  // 6. Conversie.
  const humanOrders = drawCount(served.humans, MODEL.humanConversion, rng);
  const botOrders = drawCount(served.bots, MODEL.botConversion, rng);
  const orders = humanOrders + botOrders;
  const wantedFloat =
    humanOrders * MODEL.humanTicketsPerOrder +
    botOrders * MODEL.botTicketsPerOrder +
    state.ticketCarry;
  const wanted = Math.floor(wantedFloat);
  const ticketCarry = wantedFloat - wanted;

  // 7. Stoc: decrement si rezervare cu TTL. Ce nu incape merge la revanzare.
  const alloc = allocate(state.stockRemaining, wanted);
  let stockRemaining = state.stockRemaining - alloc.granted;
  let reservedTickets = state.reservedTickets + alloc.granted;
  const resaleList = state.resaleList + alloc.shortfall;

  const reservations: ReservationBucket[] = [];
  if (alloc.granted > 0) {
    const grantedOrders = Math.max(
      1,
      Math.min(orders, Math.round((orders * alloc.granted) / Math.max(1, wanted))),
    );
    reservations.push({
      createdAt: t,
      dueAt: t + MODEL.paymentDelaySeconds,
      orders: grantedOrders,
      tickets: alloc.granted,
      attempts: 0,
      state: "pending",
    });
  }

  let soldTickets = state.soldTickets;
  let soldOrders = state.soldOrders;
  let oversold = state.oversold;
  let revenue = state.revenue;
  let paymentsFailed = state.paymentsFailed;
  let paymentsRecovered = state.paymentsRecovered;
  let doubleSubmits = state.doubleSubmits;
  let doubleSubmitsDeduped = state.doubleSubmitsDeduped;
  let holdsExpired = state.holdsExpired;
  let soldThisStep = 0;

  // 8. Fara coada, cine ia eroare da refresh si trimite comanda a doua oara.
  //    Cu plati idempotente, a doua trecere intoarce prima comanda, nu una
  //    noua. Fara, se vinde peste stoc.
  if (errors > 0) {
    const resubmits = drawCount(errors, MODEL.doubleSubmitRate, rng);
    if (resubmits > 0) {
      doubleSubmits += resubmits;
      if (guards.idempotentPayments) {
        doubleSubmitsDeduped += resubmits;
      } else {
        const dupTickets = Math.max(
          resubmits,
          Math.round(resubmits * MODEL.humanTicketsPerOrder),
        );
        soldTickets += dupTickets;
        soldOrders += resubmits;
        oversold += dupTickets;
        revenue += dupTickets * config.avgPrice;
        soldThisStep += dupTickets;
      }
    }
  }

  // 9. Plati ajunse la termen.
  for (const bucket of state.reservations) {
    if (bucket.dueAt > t || bucket.state === "failed") {
      reservations.push(bucket);
      continue;
    }
    const deltas = resolveDue(bucket, t, config, rng);
    const fromHold = Math.min(reservedTickets, bucket.tickets);
    // Biletele incasate pleaca din rezervari in vandute.
    const settledFromHold = Math.min(fromHold, deltas.settledTickets);
    reservedTickets -= settledFromHold;
    soldTickets += settledFromHold;
    soldOrders += deltas.settledOrders;
    revenue += settledFromHold * config.avgPrice;
    soldThisStep += settledFromHold;
    paymentsFailed += deltas.failedOrders;
    paymentsRecovered += deltas.recoveredOrders;
    if (deltas.duplicateTickets > 0) {
      // Comanda dubla: aceleasi bilete vandute a doua oara, peste stoc.
      soldTickets += deltas.duplicateTickets;
      oversold += deltas.duplicateTickets;
      revenue += deltas.duplicateTickets * config.avgPrice;
      soldThisStep += deltas.duplicateTickets;
    }
    for (const next of deltas.follow) reservations.push(next);
  }

  // 10. Expirarea holdurilor: stocul se intoarce in vanzare.
  const keep: ReservationBucket[] = [];
  for (const bucket of reservations) {
    if (bucket.state === "failed" && bucket.dueAt <= t) {
      const back = Math.min(reservedTickets, bucket.tickets);
      reservedTickets -= back;
      stockRemaining += back;
      holdsExpired += bucket.orders;
      continue;
    }
    keep.push(bucket);
  }

  // 11. p95 de asteptare: percentila ponderata pe persoane, din varsta
  //     bucket-urilor la admisie (fereastra glisanta) plus varsta celor care
  //     inca asteapta.
  const waitSamples: WaitSample[] = [
    ...state.waitSamples,
    ...served.samples,
  ].filter((sample) => sample.t > t - MODEL.waitWindowSeconds);
  const p95Wait = weightedP95([
    ...waitSamples.map((sample) => ({ age: sample.age, people: sample.people })),
    ...queue.map((bucket) => ({
      age: t - bucket.arrivedAt,
      people: bucket.humans + bucket.bots,
    })),
  ]);

  const admitted = served.humans + served.bots;
  const tick: Tick = {
    t,
    requests,
    admitted,
    sold: soldThisStep,
    errors,
    queueLength: queueLength(queue),
    p95: p95Wait,
  };
  const series = [...state.series, tick].slice(-MODEL.seriesCap);

  // 12. Jurnalul. Evenimentele sunt derivate din tranzitii, deci deterministe.
  if (t === 0) {
    addLog(
      "info",
      guards.fairQueue
        ? "Poarta deschisa. Sala de asteptare activa, admisie in ritm."
        : "Poarta deschisa FARA sala de asteptare. Cererile lovesc direct stocul.",
    );
  }
  if (state.oversold === 0 && oversold > 0) {
    addLog(
      "error",
      `COMANDA DUBLA: ${oversold} bilete vandute peste stoc. Fara idempotenta, retry-ul a devenit a doua comanda.`,
    );
  }
  if (state.errorsTotal === 0 && errors > 0) {
    addLog("error", `${errors} cereri respinse cu 5xx in aceasta secunda.`);
  }
  if (state.stockRemaining > 0 && stockRemaining === 0) {
    addLog("warn", `Stoc epuizat la t=${t}s. Restul merge pe lista de revanzare.`);
  }
  if (state.paymentsRecovered === 0 && paymentsRecovered > 0) {
    addLog("good", "Prima plata cazuta, reluata cu aceeasi cheie si recuperata.");
  }
  if (state.shadowQueue < 10_000 && shadowQueue >= 10_000) {
    addLog("good", "10.000 de boti stau in shadow queue si cred ca asteapta.");
  }
  if (t > 0 && t % 60 === 0) {
    addLog(
      "info",
      `t=${t}s | in coada ${tick.queueLength} | vandute ${soldTickets} | p95 ${p95Wait}s | erori cumulate ${state.errorsTotal + errors}`,
    );
  }

  const finished =
    t + 1 >= config.waveSeconds && tick.queueLength === 0 && keep.length === 0;
  if (!state.finished && finished) {
    addLog(
      "good",
      `On-sale incheiat: ${soldTickets} bilete, ${Math.round(revenue).toLocaleString("ro-RO")} lei, ${oversold} peste stoc.`,
    );
  }

  return {
    t: t + 1,
    rngState: rng.state(),
    arrivalCarry: arrivals.carry,
    ticketCarry,
    queue,
    shadowQueue,
    reservations: keep,
    stockRemaining,
    reservedTickets,
    soldTickets,
    soldOrders,
    oversold,
    revenue,
    humansServed: state.humansServed + served.humans,
    admittedTotal: state.admittedTotal + admitted,
    botsPassed,
    botsBlocked,
    paymentsFailed,
    paymentsRecovered,
    doubleSubmits,
    doubleSubmitsDeduped,
    holdsExpired,
    resaleList,
    errorsTotal: state.errorsTotal + errors,
    waitSamples,
    p95Wait,
    series,
    log: [...state.log, ...log].slice(-MODEL.logCap),
    finished,
  };
}

/** Ruleaza n pasi. Folosit de teste si de butonul de viteza. */
export function run(config: Config, steps: number, from?: RunState): RunState {
  let state = from ?? initialState(config);
  for (let i = 0; i < steps; i += 1) state = step(state, config);
  return state;
}

export function metrics(state: RunState, config: Config): Metrics {
  return {
    queueLength: queueLength(state.queue),
    inShadow: state.shadowQueue,
    sold: state.soldTickets,
    stockRemaining: state.stockRemaining,
    reserved: state.reservedTickets,
    oversold: state.oversold,
    p95Wait: state.p95Wait,
    revenue: state.revenue,
    botsBlocked: state.botsBlocked,
    botsPassed: state.botsPassed,
    paymentsFailed: state.paymentsFailed,
    paymentsRecovered: state.paymentsRecovered,
    holdsExpired: state.holdsExpired,
    resaleList: state.resaleList,
    humansServed: state.humansServed,
    errorsTotal: state.errorsTotal,
    doubleSubmits: state.doubleSubmits,
    doubleSubmitsDeduped: state.doubleSubmitsDeduped,
    invariantOk: invariant(state, config),
  };
}

/**
 * Invariantul de aur: stoc + rezervari active + vandute - peste stoc trebuie
 * sa fie mereu stocul initial. Daca asta cade, modelul e gresit.
 */
export function invariant(state: RunState, config: Config): boolean {
  return (
    state.stockRemaining +
      state.reservedTickets +
      state.soldTickets -
      state.oversold ===
    config.stock
  );
}
