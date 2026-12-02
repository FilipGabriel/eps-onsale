import { describe, expect, it } from "vitest";
import {
  DEFAULT_CONFIG,
  MemoryInventoryStore,
  admit,
  arrivalRate,
  initialState,
  invariant,
  metrics,
  run,
  step,
  weightedP95,
  type Config,
} from "./index";

function withConfig(patch: Partial<Config>): Config {
  return { ...DEFAULT_CONFIG, ...patch };
}

function unprotected(patch: Partial<Config> = {}): Config {
  return withConfig({
    ...patch,
    protections: { fairQueue: false, antiBot: false, idempotentPayments: false },
  });
}

describe("sosiri", () => {
  it("insumate dau publicul configurat, cu toleranta de 2%", () => {
    for (const config of [
      DEFAULT_CONFIG,
      withConfig({ audience: 250_000, waveSeconds: 300 }),
      withConfig({ audience: 12_345, waveSeconds: 900 }),
    ]) {
      let total = 0;
      for (let t = 0; t < config.waveSeconds; t += 1) {
        total += arrivalRate(t, config);
      }
      expect(Math.abs(total - config.audience) / config.audience).toBeLessThan(
        0.02,
      );
    }
  });

  it("sunt zero dupa terminarea valului", () => {
    expect(arrivalRate(DEFAULT_CONFIG.waveSeconds, DEFAULT_CONFIG)).toBe(0);
    expect(arrivalRate(DEFAULT_CONFIG.waveSeconds + 50, DEFAULT_CONFIG)).toBe(0);
  });
});

describe("coada", () => {
  it("respecta FIFO: un bucket mai nou nu e servit inaintea unuia mai vechi", () => {
    const queue = [
      { arrivedAt: 0, humans: 100, bots: 0 },
      { arrivedAt: 1, humans: 100, bots: 0 },
      { arrivedAt: 2, humans: 100, bots: 0 },
    ];
    const result = admit(queue, 5, 150, true, true);
    expect(result.humans).toBe(150);
    // Bucket-ul de la t=0 e golit complet, cel de la t=1 pe jumatate, cel de
    // la t=2 neatins.
    expect(result.queue).toEqual([
      { arrivedAt: 1, humans: 50, bots: 0 },
      { arrivedAt: 2, humans: 100, bots: 0 },
    ]);
    expect(result.samples[0]).toEqual({ t: 5, age: 5, people: 100 });
  });

  it("fara coada corecta, cine a venit ultimul trece primul", () => {
    const queue = [
      { arrivedAt: 0, humans: 100, bots: 0 },
      { arrivedAt: 9, humans: 100, bots: 0 },
    ];
    const result = admit(queue, 10, 100, false, true);
    expect(result.queue).toEqual([{ arrivedAt: 0, humans: 100, bots: 0 }]);
  });

  it("p95 e ponderata pe numarul de persoane", () => {
    expect(
      weightedP95([
        { age: 1, people: 940 },
        { age: 300, people: 60 },
      ]),
    ).toBe(300);
    expect(
      weightedP95([
        { age: 1, people: 999 },
        { age: 300, people: 1 },
      ]),
    ).toBe(1);
  });
});

describe("protectii", () => {
  it("cu protectiile active, oversold e 0 pe 2000 de pasi, la orice seed din [1..20]", () => {
    for (let seed = 1; seed <= 20; seed += 1) {
      const config = withConfig({ seed });
      const state = run(config, 2000);
      expect(state.oversold).toBe(0);
      expect(state.errorsTotal).toBe(0);
      expect(metrics(state, config).invariantOk).toBe(true);
    }
  });

  it("fara idempotenta, oversold e strict pozitiv", () => {
    for (let seed = 1; seed <= 5; seed += 1) {
      const config = withConfig({
        seed,
        protections: { fairQueue: true, antiBot: true, idempotentPayments: false },
      });
      expect(run(config, 1200).oversold).toBeGreaterThan(0);
    }
  });

  it("fara protectii apar erori, iar botii primesc o felie mai mare", () => {
    const open = run(unprotected({ seed: 3 }), 600);
    const guarded = run(withConfig({ seed: 3 }), 600);
    expect(open.errorsTotal).toBeGreaterThan(0);
    expect(open.oversold).toBeGreaterThan(0);
    expect(open.botsPassed).toBeGreaterThan(guarded.botsPassed * 5);
    expect(guarded.botsBlocked).toBeGreaterThan(0);
    expect(guarded.shadowQueue).toBe(guarded.botsBlocked);
    const peak = (ticks: { p95: number }[]) =>
      ticks.reduce((max, tick) => Math.max(max, tick.p95), 0);
    expect(peak(open.series)).toBeGreaterThan(peak(guarded.series));
  });
});

describe("invariant", () => {
  it("stoc + rezervari + vandute - oversold e mereu stocul initial", () => {
    for (const config of [
      withConfig({ seed: 11 }),
      unprotected({ seed: 12 }),
      withConfig({
        seed: 13,
        stock: 900,
        capacity: 600,
        holdSeconds: 40,
        failRate: 0.4,
      }),
      withConfig({
        seed: 14,
        protections: { fairQueue: true, antiBot: false, idempotentPayments: false },
      }),
    ]) {
      let state = initialState(config);
      expect(invariant(state, config)).toBe(true);
      for (let i = 0; i < 1200; i += 1) {
        state = step(state, config);
        if (!invariant(state, config)) {
          throw new Error(
            `invariant rupt la t=${state.t}: stoc ${state.stockRemaining} + rezervate ${state.reservedTickets} + vandute ${state.soldTickets} - oversold ${state.oversold} != ${config.stock}`,
          );
        }
      }
    }
  });

  it("nu se vinde mai mult decat stocul cat timp protectiile sunt active", () => {
    const config = withConfig({ seed: 19, stock: 5_000 });
    const state = run(config, 2000);
    expect(state.soldTickets).toBeLessThanOrEqual(config.stock);
    expect(state.resaleList).toBeGreaterThan(0);
  });
});

describe("determinism", () => {
  it("doua rulari cu acelasi seed dau stari identice", () => {
    const config = withConfig({ seed: 42 });
    expect(run(config, 400)).toEqual(run(config, 400));
    const open = unprotected({ seed: 42 });
    expect(run(open, 400)).toEqual(run(open, 400));
  });

  it("seed diferit da rezultat diferit", () => {
    expect(run(withConfig({ seed: 1 }), 400).soldTickets).not.toBe(
      run(withConfig({ seed: 2 }), 400).soldTickets,
    );
  });

  it("step() nu muta starea primita", () => {
    const config = withConfig({ seed: 5 });
    const before = run(config, 120);
    const snapshot = structuredClone(before);
    step(before, config);
    expect(before).toEqual(snapshot);
  });
});

describe("MemoryInventoryStore", () => {
  it("aceeasi Idempotency-Key intoarce aceeasi rezervare, nu una noua", () => {
    const store = new MemoryInventoryStore(10);
    const first = store.reserve({ key: "k-1", eventId: "nibiru", tickets: 2, now: 0 });
    const second = store.reserve({ key: "k-1", eventId: "nibiru", tickets: 2, now: 1 });
    expect(first.ok && second.ok).toBe(true);
    if (!first.ok || !second.ok) return;
    expect(second.deduplicated).toBe(true);
    expect(second.reservation.id).toBe(first.reservation.id);
    expect(store.snapshot(1).available).toBe(8);
  });

  it("holdul expirat intoarce stocul in vanzare", () => {
    const store = new MemoryInventoryStore(4, 1000);
    store.reserve({ key: "k-2", eventId: "nibiru", tickets: 4, now: 0 });
    expect(store.snapshot(0).available).toBe(0);
    expect(store.snapshot(2000).available).toBe(4);
  });

  it("nu vinde peste stoc", () => {
    const store = new MemoryInventoryStore(3);
    expect(store.reserve({ key: "a", eventId: "e", tickets: 3, now: 0 }).ok).toBe(true);
    const over = store.reserve({ key: "b", eventId: "e", tickets: 1, now: 0 });
    expect(over.ok).toBe(false);
  });
});
