import { MemoryInventoryStore } from "@/lib/engine/inventory";

export interface PaymentRecord {
  paymentId: string;
  attempt: number;
  state: "captured" | "retry_scheduled" | "released";
  backoffMs: number | null;
  detail: string;
}

/**
 * Store in memorie, in spatele interfetei InventoryStore. Pe serverless
 * memoria nu persista intre instante si nu e partajata, deci asta NU e o baza
 * de date: e implementarea de referinta. In productie aici sta Redis, cu
 * DECRBY atomic pe cheia de stoc, TTL pe rezervare si SET NX pe
 * Idempotency-Key. Logica de deasupra nu se schimba.
 */
const globals = globalThis as unknown as {
  __epsInventory?: MemoryInventoryStore;
  __epsPayments?: Map<string, PaymentRecord>;
};

export const EVENT_STOCK = 40_000;

export const inventory: MemoryInventoryStore =
  globals.__epsInventory ?? new MemoryInventoryStore(EVENT_STOCK);
globals.__epsInventory = inventory;

export const payments: Map<string, PaymentRecord> =
  globals.__epsPayments ?? new Map<string, PaymentRecord>();
globals.__epsPayments = payments;
