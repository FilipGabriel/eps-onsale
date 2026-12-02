import type { QueueBucket, WaitSample } from "./types";
import { botAdmissionShare } from "./bots";

export function queueLength(queue: QueueBucket[]): number {
  let total = 0;
  for (const bucket of queue) total += bucket.humans + bucket.bots;
  return total;
}

export interface AdmitResult {
  queue: QueueBucket[];
  humans: number;
  bots: number;
  samples: WaitSample[];
}

/**
 * Admisie in ritm. Cu coada corecta se serveste strict in ordinea intrarii,
 * cel mai vechi bucket primul. Fara ea, cererile lovesc direct stocul: cine
 * da refresh acum trece peste cine asteapta de trei minute, deci servim
 * dinspre cel mai nou si cei vechi flamanzesc.
 */
export function admit(
  queue: QueueBucket[],
  t: number,
  capacity: number,
  fairQueue: boolean,
  antiBot: boolean,
): AdmitResult {
  const working = queue.map((bucket) => ({ ...bucket }));
  const samples: WaitSample[] = [];
  let left = Math.max(0, Math.floor(capacity));
  let humans = 0;
  let bots = 0;

  const order = working.map((_, index) => index);
  if (!fairQueue) order.reverse();

  for (const index of order) {
    if (left <= 0) break;
    const bucket = working[index];
    const available = bucket.humans + bucket.bots;
    if (available <= 0) continue;

    const take = Math.min(left, available);
    const botFraction = bucket.bots / available;
    const share = botAdmissionShare(botFraction, antiBot);
    let takeBots = Math.min(bucket.bots, Math.round(take * share));
    let takeHumans = Math.min(bucket.humans, take - takeBots);
    // Daca una din laturi s-a terminat, restul vine din cealalta.
    if (takeHumans + takeBots < take) {
      const rest = take - takeHumans - takeBots;
      const extraBots = Math.min(bucket.bots - takeBots, rest);
      takeBots += extraBots;
      takeHumans += Math.min(bucket.humans - takeHumans, rest - extraBots);
    }

    bucket.humans -= takeHumans;
    bucket.bots -= takeBots;
    const taken = takeHumans + takeBots;
    left -= taken;
    humans += takeHumans;
    bots += takeBots;
    samples.push({ t, age: t - bucket.arrivedAt, people: taken });
  }

  return {
    queue: working.filter((bucket) => bucket.humans + bucket.bots > 0),
    humans,
    bots,
    samples,
  };
}

export interface AgeWeight {
  age: number;
  people: number;
}

/** Percentila 95 ponderata pe numarul de persoane. */
export function weightedP95(samples: AgeWeight[]): number {
  const rows = samples.filter((row) => row.people > 0);
  if (rows.length === 0) return 0;
  rows.sort((a, b) => a.age - b.age);
  const total = rows.reduce((sum, row) => sum + row.people, 0);
  const target = total * 0.95;
  let seen = 0;
  for (const row of rows) {
    seen += row.people;
    if (seen >= target) return row.age;
  }
  return rows[rows.length - 1].age;
}
