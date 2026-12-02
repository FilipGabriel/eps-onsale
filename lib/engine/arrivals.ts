import type { Config } from "./types";
import { MODEL } from "./types";

export function tauOf(waveSeconds: number): number {
  return Math.max(1, waveSeconds * MODEL.tauFactor);
}

/**
 * arrivals(t) = audience * k * exp(-t / tau), cu k normalizat ca integrala
 * peste durata valului sa dea exact publicul. Zero dupa val.
 */
export function arrivalRate(t: number, config: Config): number {
  if (t < 0 || t >= config.waveSeconds) return 0;
  const tau = tauOf(config.waveSeconds);
  const k = 1 / (tau * (1 - Math.exp(-config.waveSeconds / tau)));
  return config.audience * k * Math.exp(-t / tau);
}

export interface ArrivalSplit {
  humans: number;
  bots: number;
  carry: number;
}

/**
 * Taie rata continua in oameni intregi. Restul fractionar se duce in pasul
 * urmator prin carry, altfel rotunjirea pierde zeci de mii de sosiri.
 */
export function splitArrivals(
  rate: number,
  carry: number,
  botShare: number,
): ArrivalSplit {
  const total = rate + carry;
  const whole = Math.floor(total);
  const bots = Math.round(whole * botShare);
  return { humans: whole - bots, bots, carry: total - whole };
}
