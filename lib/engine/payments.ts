import type { Rng } from "./rng";
import { drawCount } from "./rng";
import type { Config, ReservationBucket } from "./types";
import { MODEL } from "./types";

/** Retry cu backoff exponential: 2s, 4s, 8s, plafonat la 16s. */
export function backoffSeconds(attempt: number): number {
  return Math.min(16, 2 ** Math.max(1, attempt));
}

export interface PaymentDeltas {
  settledOrders: number;
  settledTickets: number;
  failedOrders: number;
  recoveredOrders: number;
  /** Bilete vandute a doua oara, deci peste stoc. */
  duplicateTickets: number;
  duplicateOrders: number;
  follow: ReservationBucket[];
}

const EMPTY: PaymentDeltas = {
  settledOrders: 0,
  settledTickets: 0,
  failedOrders: 0,
  recoveredOrders: 0,
  duplicateTickets: 0,
  duplicateOrders: 0,
  follow: [],
};

/**
 * Verdictul de plata pentru un bucket de rezervari ajuns la termen.
 *
 * Cu idempotenta, o plata cazuta se reia cu aceeasi cheie si ori se
 * recupereaza, ori expira si elibereaza stocul. Fara idempotenta, retry-ul
 * ajunge o a doua comanda: bilete vandute peste stoc.
 */
export function resolveDue(
  bucket: ReservationBucket,
  t: number,
  config: Config,
  rng: Rng,
): PaymentDeltas {
  if (bucket.state === "retry") {
    return {
      ...EMPTY,
      settledOrders: bucket.orders,
      settledTickets: bucket.tickets,
      recoveredOrders: bucket.orders,
    };
  }
  if (bucket.state !== "pending" || bucket.orders <= 0) return EMPTY;

  const failedOrders = drawCount(bucket.orders, config.failRate, rng);
  const okOrders = bucket.orders - failedOrders;
  const okTickets =
    failedOrders === 0
      ? bucket.tickets
      : Math.min(
          bucket.tickets,
          Math.round((bucket.tickets * okOrders) / bucket.orders),
        );
  const failedTickets = bucket.tickets - okTickets;

  if (failedOrders === 0) {
    return { ...EMPTY, settledOrders: okOrders, settledTickets: okTickets };
  }

  const follow: ReservationBucket[] = [];
  const expiresAt = Math.max(t, bucket.createdAt + config.holdSeconds);

  if (config.protections.idempotentPayments) {
    const recovered = drawCount(failedOrders, MODEL.recoveryRate, rng);
    const recoveredTickets = Math.min(
      failedTickets,
      Math.round((failedTickets * recovered) / failedOrders),
    );
    if (recovered > 0) {
      follow.push({
        createdAt: bucket.createdAt,
        dueAt: t + backoffSeconds(bucket.attempts + 1),
        orders: recovered,
        tickets: recoveredTickets,
        attempts: bucket.attempts + 1,
        state: "retry",
      });
    }
    const lostOrders = failedOrders - recovered;
    const lostTickets = failedTickets - recoveredTickets;
    if (lostOrders > 0 || lostTickets > 0) {
      follow.push({
        createdAt: bucket.createdAt,
        dueAt: expiresAt,
        orders: lostOrders,
        tickets: lostTickets,
        attempts: bucket.attempts + 1,
        state: "failed",
      });
    }
    return {
      ...EMPTY,
      settledOrders: okOrders,
      settledTickets: okTickets,
      failedOrders,
      follow,
    };
  }

  const duplicateOrders = drawCount(failedOrders, MODEL.duplicateRate, rng);
  const duplicateTickets = Math.min(
    failedTickets,
    Math.round((failedTickets * duplicateOrders) / failedOrders),
  );
  const lostOrders = failedOrders - duplicateOrders;
  const lostTickets = failedTickets - duplicateTickets;
  if (lostOrders > 0 || lostTickets > 0) {
    follow.push({
      createdAt: bucket.createdAt,
      dueAt: expiresAt,
      orders: lostOrders,
      tickets: lostTickets,
      attempts: bucket.attempts + 1,
      state: "failed",
    });
  }

  return {
    ...EMPTY,
    // Comanda dubla se incaseaza de doua ori: o data din rezervare, o data
    // peste stoc.
    settledOrders: okOrders + duplicateOrders,
    settledTickets: okTickets + duplicateTickets,
    failedOrders,
    duplicateOrders,
    duplicateTickets,
    follow,
  };
}
