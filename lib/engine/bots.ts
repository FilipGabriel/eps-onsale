import type { Rng } from "./rng";
import { drawCount } from "./rng";
import { MODEL } from "./types";

export interface BotVerdict {
  /** Intra in shadow queue: nu primesc eroare, ca sa nu schimbe tactica. */
  blocked: number;
  passed: number;
}

export function screenBots(bots: number, antiBot: boolean, rng: Rng): BotVerdict {
  if (bots <= 0) return { blocked: 0, passed: 0 };
  if (!antiBot) return { blocked: 0, passed: bots };
  const blocked = drawCount(bots, MODEL.botCatchRate, rng);
  return { blocked, passed: bots - blocked };
}

/**
 * Felia de admisii care ajunge la boti. Cu anti-bot, exact ponderea lor in
 * coada. Fara, ponderea inmultita cu avantajul de retry, plafonata la 1.
 */
export function botAdmissionShare(botFraction: number, antiBot: boolean): number {
  if (antiBot) return botFraction;
  return Math.min(1, botFraction * MODEL.botRetryAdvantage);
}
