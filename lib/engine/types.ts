/**
 * Modelul unui on-sale. Modul pur: nicio dependenta de React, Next sau DOM.
 * Pasul de simulare e 1 secunda de timp de eveniment.
 */

export interface Protections {
  /** Sala de asteptare cu admisie in ritm, strict FIFO. */
  fairQueue: boolean;
  /** Scoring si shadow queue pentru trafic automat. */
  antiBot: boolean;
  /** Idempotency-Key pe rezervare si pe verdictul de plata. */
  idempotentPayments: boolean;
}

export interface Config {
  seed: number;
  /** Cati oameni vin peste tot valul. */
  audience: number;
  /** Durata valului de sosiri, in secunde. */
  waveSeconds: number;
  stock: number;
  /** Fractiunea de trafic automat din sosiri, 0..1. */
  botShare: number;
  /** Fractiunea de plati care cad, 0..1. */
  failRate: number;
  /** Comenzi admise pe secunda. */
  capacity: number;
  /** TTL-ul rezervarii, in secunde. */
  holdSeconds: number;
  avgPrice: number;
  protections: Protections;
}

/** Constantele modelului, scoase din cod ca sa fie citibile si testabile. */
export const MODEL = {
  /** tau = durata * factor. Sosirile sunt concentrate in fata. */
  tauFactor: 0.17,
  botCatchRate: 0.92,
  /** Fara anti-bot, botii dau retry mai repede si fura o felie mai mare. */
  botRetryAdvantage: 1.8,
  /** erori = min(supra, capacitate * factor) */
  errorCapFactor: 2.2,
  humanConversion: 0.72,
  botConversion: 0.95,
  humanTicketsPerOrder: 1.8,
  botTicketsPerOrder: 2.6,
  /** Plata se decide la 22s dupa rezervare. */
  paymentDelaySeconds: 22,
  /** Cu idempotenta, atatea din platile cazute se recupereaza la retry. */
  recoveryRate: 0.78,
  /** Fara idempotenta, atatea din platile cazute produc comenzi duble. */
  duplicateRate: 0.35,
  /** Fara coada, o parte din cei care primesc eroare trimit comanda a doua oara. */
  doubleSubmitRate: 0.06,
  /** Fereastra glisanta pentru p95, in secunde. */
  waitWindowSeconds: 60,
  seriesCap: 900,
  logCap: 150,
} as const;

export const DEFAULT_CONFIG: Config = {
  seed: 7,
  audience: 100_000,
  waveSeconds: 600,
  stock: 40_000,
  botShare: 0.35,
  failRate: 0.12,
  capacity: 250,
  holdSeconds: 480,
  avgPrice: 420,
  protections: { fairQueue: true, antiBot: true, idempotentPayments: true },
};

/** O secunda de sosiri. Coada e o lista de bucket-uri, cel mai vechi primul. */
export interface QueueBucket {
  arrivedAt: number;
  humans: number;
  bots: number;
}

export type ReservationState = "pending" | "retry" | "failed";

/**
 * Rezervarile se tin agregat, un bucket pe secunda, nu un obiect pe persoana:
 * acelasi comportament, dar starea ramane mica si comparabila cu deep equal.
 */
export interface ReservationBucket {
  createdAt: number;
  /** Momentul la care bucket-ul trebuie reevaluat. */
  dueAt: number;
  orders: number;
  tickets: number;
  attempts: number;
  state: ReservationState;
}

export interface WaitSample {
  t: number;
  age: number;
  people: number;
}

export interface Tick {
  t: number;
  requests: number;
  admitted: number;
  sold: number;
  errors: number;
  queueLength: number;
  p95: number;
}

export type Severity = "info" | "good" | "warn" | "error";

export interface LogEntry {
  t: number;
  severity: Severity;
  text: string;
}

export interface RunState {
  t: number;
  rngState: number;
  arrivalCarry: number;
  ticketCarry: number;

  queue: QueueBucket[];
  /** Botii prinsi: o coada care nu avanseaza niciodata. */
  shadowQueue: number;
  reservations: ReservationBucket[];

  stockRemaining: number;
  reservedTickets: number;
  soldTickets: number;
  soldOrders: number;
  /** Bilete vandute peste stoc. Trebuie sa fie 0 cu protectiile active. */
  oversold: number;
  revenue: number;

  humansServed: number;
  admittedTotal: number;
  botsPassed: number;
  botsBlocked: number;
  paymentsFailed: number;
  paymentsRecovered: number;
  doubleSubmits: number;
  doubleSubmitsDeduped: number;
  holdsExpired: number;
  resaleList: number;
  errorsTotal: number;

  waitSamples: WaitSample[];
  p95Wait: number;
  series: Tick[];
  log: LogEntry[];
  finished: boolean;
}

export interface Metrics {
  queueLength: number;
  inShadow: number;
  sold: number;
  stockRemaining: number;
  reserved: number;
  oversold: number;
  p95Wait: number;
  revenue: number;
  botsBlocked: number;
  botsPassed: number;
  paymentsFailed: number;
  paymentsRecovered: number;
  holdsExpired: number;
  resaleList: number;
  humansServed: number;
  errorsTotal: number;
  doubleSubmits: number;
  doubleSubmitsDeduped: number;
  invariantOk: boolean;
}
