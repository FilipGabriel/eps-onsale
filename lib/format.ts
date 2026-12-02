/** Formatare fara Intl: acelasi rezultat pe server si in browser, deci fara
 *  neconcordante la hidratare. */
export function formatNumber(value: number): string {
  const rounded = Math.round(Number.isFinite(value) ? value : 0);
  const sign = rounded < 0 ? "-" : "";
  const digits = Math.abs(rounded).toString();
  let out = "";
  for (let i = 0; i < digits.length; i += 1) {
    if (i > 0 && (digits.length - i) % 3 === 0) out += ".";
    out += digits[i];
  }
  return sign + out;
}

export function formatLei(value: number): string {
  return `${formatNumber(value)} lei`;
}

export function formatClock(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function formatWait(seconds: number): string {
  if (seconds < 90) return `${Math.round(seconds)}s`;
  return `${formatClock(seconds)} min`;
}
