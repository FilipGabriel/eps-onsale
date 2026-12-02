/**
 * Stoc cu rezervari pe TTL.
 *
 * `allocate` e partea pura folosita de simulare. `MemoryInventoryStore` e
 * implementarea din spatele rutei POST /api/inventory/reserve.
 */

export interface Allocation {
  granted: number;
  /** Ce nu a incaput in stoc nu se pierde: intra pe lista de revanzare. */
  shortfall: number;
}

export function allocate(stockRemaining: number, wanted: number): Allocation {
  const granted = Math.max(0, Math.min(stockRemaining, wanted));
  return { granted, shortfall: Math.max(0, wanted - granted) };
}

export type HoldState = "held" | "paid" | "released";

export interface Reservation {
  id: string;
  key: string;
  eventId: string;
  tickets: number;
  createdAt: number;
  expiresAt: number;
  state: HoldState;
}

export interface ReserveInput {
  key: string;
  eventId: string;
  tickets: number;
  now: number;
}

export interface ReserveOk {
  ok: true;
  reservation: Reservation;
  /** true daca aceeasi Idempotency-Key a mai fost vazuta: nu s-a scazut nimic. */
  deduplicated: boolean;
  available: number;
}

export interface ReserveErr {
  ok: false;
  reason: "sold_out" | "bad_request";
  available: number;
}

export type ReserveResult = ReserveOk | ReserveErr;

export interface StoreSnapshot {
  stock: number;
  held: number;
  sold: number;
  available: number;
  reservations: number;
}

export interface InventoryStore {
  reserve(input: ReserveInput): ReserveResult;
  confirm(id: string, now: number): Reservation | null;
  release(id: string, now: number): Reservation | null;
  sweep(now: number): number;
  snapshot(now: number): StoreSnapshot;
  reset(stock: number): void;
}

/**
 * In productie asta e Redis: DECRBY atomic pe cheia de stoc plus o cheie de
 * rezervare cu TTL, iar Idempotency-Key e un SET NX. Interfata exista exact
 * ca inlocuirea sa nu atinga logica de deasupra.
 */
export class MemoryInventoryStore implements InventoryStore {
  private stock: number;
  private sold = 0;
  private holds = new Map<string, Reservation>();
  private byKey = new Map<string, string>();
  private counter = 0;
  private ttlMs: number;

  constructor(stock: number, ttlMs = 8 * 60 * 1000) {
    this.stock = stock;
    this.ttlMs = ttlMs;
  }

  reserve(input: ReserveInput): ReserveResult {
    this.sweep(input.now);
    const tickets = Math.floor(input.tickets);
    if (!input.key || !Number.isFinite(tickets) || tickets < 1 || tickets > 10) {
      return { ok: false, reason: "bad_request", available: this.available() };
    }

    const known = this.byKey.get(input.key);
    if (known) {
      const existing = this.holds.get(known);
      if (existing) {
        return {
          ok: true,
          reservation: existing,
          deduplicated: true,
          available: this.available(),
        };
      }
    }

    if (this.available() < tickets) {
      return { ok: false, reason: "sold_out", available: this.available() };
    }

    this.counter += 1;
    const reservation: Reservation = {
      id: `res_${this.counter.toString(36)}_${(input.key.length * 7919).toString(36)}`,
      key: input.key,
      eventId: input.eventId,
      tickets,
      createdAt: input.now,
      expiresAt: input.now + this.ttlMs,
      state: "held",
    };
    this.holds.set(reservation.id, reservation);
    this.byKey.set(input.key, reservation.id);
    return { ok: true, reservation, deduplicated: false, available: this.available() };
  }

  confirm(id: string, now: number): Reservation | null {
    const hold = this.holds.get(id);
    if (!hold) return null;
    if (hold.state === "paid") return hold;
    if (hold.state === "released") return null;
    if (hold.expiresAt <= now) {
      hold.state = "released";
      return null;
    }
    hold.state = "paid";
    this.sold += hold.tickets;
    return hold;
  }

  release(id: string, now: number): Reservation | null {
    const hold = this.holds.get(id);
    if (!hold || hold.state !== "held") return null;
    hold.state = "released";
    hold.expiresAt = now;
    return hold;
  }

  sweep(now: number): number {
    let expired = 0;
    for (const hold of this.holds.values()) {
      if (hold.state === "held" && hold.expiresAt <= now) {
        hold.state = "released";
        expired += hold.tickets;
      }
    }
    return expired;
  }

  snapshot(now: number): StoreSnapshot {
    this.sweep(now);
    return {
      stock: this.stock,
      held: this.held(),
      sold: this.sold,
      available: this.available(),
      reservations: this.holds.size,
    };
  }

  reset(stock: number): void {
    this.stock = stock;
    this.sold = 0;
    this.holds.clear();
    this.byKey.clear();
    this.counter = 0;
  }

  private held(): number {
    let total = 0;
    for (const hold of this.holds.values()) {
      if (hold.state === "held") total += hold.tickets;
    }
    return total;
  }

  private available(): number {
    return Math.max(0, this.stock - this.sold - this.held());
  }
}
