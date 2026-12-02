"use client";

import { useEffect, useState } from "react";
import { formatClock, formatNumber, formatWait } from "@/lib/format";

interface Props {
  queueLength: number;
  admittedTotal: number;
  capacity: number;
  stock: number;
  stockRemaining: number;
  holdSeconds: number;
  t: number;
}

interface Issued {
  token: string;
  position: number;
  admittedAtIssue: number;
}

function encodeB64Url(value: string): string {
  return btoa(value).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decodeB64Url(value: string): string {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/");
  return atob(padded + "=".repeat((4 - (padded.length % 4)) % 4));
}

export function FanCard({
  queueLength,
  admittedTotal,
  capacity,
  stock,
  stockRemaining,
  holdSeconds,
  t,
}: Props) {
  const [issued, setIssued] = useState<Issued | null>(null);
  const [verdict, setVerdict] = useState<string | null>(null);
  const [forged, setForged] = useState<string | null>(null);
  const [admittedAt, setAdmittedAt] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const position = issued
    ? Math.max(0, issued.position - (admittedTotal - issued.admittedAtIssue))
    : null;

  useEffect(() => {
    if (position === 0 && admittedAt === null) setAdmittedAt(t);
  }, [position, admittedAt, t]);

  const takePlace = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/queue/token", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          eventId: "nibiru-2027",
          position: Math.max(1, queueLength),
        }),
      });
      const data = (await response.json()) as {
        token: string;
        payload: { position: number };
        secretSource: string;
      };
      setIssued({
        token: data.token,
        position: data.payload.position,
        admittedAtIssue: admittedTotal,
      });
      setAdmittedAt(null);
      setForged(null);
      setVerdict(
        `${response.status} · poziția ${formatNumber(data.payload.position)} semnată HMAC-SHA256 · secret: ${data.secretSource}`,
      );
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    if (!issued) return;
    const response = await fetch(
      `/api/queue/token?t=${encodeURIComponent(issued.token)}`,
    );
    const data = (await response.json()) as {
      ok?: boolean;
      position?: number;
      reason?: string;
    };
    setVerdict(
      `${response.status} · ${data.ok ? `poziție validă: ${formatNumber(data.position ?? 0)}` : (data.reason ?? "respins")}`,
    );
  };

  const forge = async () => {
    if (!issued) return;
    const [encoded, signature] = issued.token.split(".");
    const payload = JSON.parse(decodeB64Url(encoded)) as Record<string, unknown>;
    payload.position = 1;
    const tampered = `${encodeB64Url(JSON.stringify(payload))}.${signature}`;
    const response = await fetch(
      `/api/queue/token?t=${encodeURIComponent(tampered)}`,
    );
    const data = (await response.json()) as { reason?: string };
    setForged(`${response.status} · ${data.reason ?? "respins"}`);
  };

  const progress =
    issued && position !== null
      ? Math.min(1, 1 - position / Math.max(1, issued.position))
      : 0;
  const holdLeft =
    admittedAt !== null ? Math.max(0, holdSeconds - (t - admittedAt)) : null;

  return (
    <div className="rounded-[24px] border border-hairline bg-sky/35 p-4 sm:p-6">
      <p className="mono text-[10px] uppercase tracking-[0.12em] text-ink-soft">
        ce vede fanul
      </p>
      <h3 className="display mt-1 text-2xl sm:text-3xl">Locul tău în coadă</h3>

      {issued === null ? (
        <>
          <p className="mt-2 max-w-md text-[14px] text-ink-soft">
            Tokenul de coadă se emite înainte de ora H și e semnat pe server.
            Poziția nu stă în browser, deci nu se poate negocia din consolă.
          </p>
          <button
            type="button"
            onClick={takePlace}
            disabled={busy}
            className="pill mt-4 bg-pink px-6 py-3 text-[13px] font-bold uppercase tracking-wide text-white disabled:opacity-60"
          >
            Ia-ți locul în coadă
          </button>
        </>
      ) : (
        <>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-[16px] bg-white p-3">
              <p className="mono text-[10px] uppercase text-ink-soft">
                poziția ta
              </p>
              <p className="display num text-3xl">
                {position === 0 ? "INTRAT" : formatNumber(position ?? 0)}
              </p>
            </div>
            <div className="rounded-[16px] bg-white p-3">
              <p className="mono text-[10px] uppercase text-ink-soft">
                estimare intrare
              </p>
              <p className="display num text-3xl">
                {position === 0
                  ? "acum"
                  : formatWait((position ?? 0) / Math.max(1, capacity))}
              </p>
            </div>
            <div className="rounded-[16px] bg-white p-3">
              <p className="mono text-[10px] uppercase text-ink-soft">
                bilete rămase
              </p>
              <p className="display num text-3xl">
                {formatNumber(stockRemaining)}
              </p>
            </div>
          </div>

          <div className="pill mt-4 h-3 w-full overflow-hidden bg-white">
            <div
              className="pill h-full bg-pink transition-[width] duration-500"
              style={{ width: `${Math.round(progress * 100)}%` }}
            />
          </div>
          <p className="mono mt-1 text-[10px] text-ink-soft">
            {formatNumber(Math.round(progress * 100))}% din coada dinaintea ta a
            intrat · stoc total {formatNumber(stock)}
          </p>

          {holdLeft !== null && (
            <div className="mt-4 rounded-[16px] border-2 border-pink/40 bg-white p-4">
              <p className="mono text-[10px] uppercase tracking-wide text-pink">
                ai intrat · bilete rezervate pe numele tău
              </p>
              <p className="display num mt-1 text-4xl">
                {formatClock(holdLeft)}
              </p>
              <p className="mt-1 text-[13px] text-ink-soft">
                Biletele sunt scoase din stoc și ținute pentru tine. Dacă nu
                plătești până la zero, se întorc în vânzare — nimeni nu cumpără
                ce ai tu în mână.
              </p>
            </div>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={verify}
              className="pill border border-ink/20 bg-white px-4 py-2 text-[12px] font-semibold uppercase tracking-wide"
            >
              Verifică tokenul
            </button>
            <button
              type="button"
              onClick={forge}
              className="pill border-2 border-red/60 px-4 py-2 text-[12px] font-bold uppercase tracking-wide text-red"
            >
              Falsifică poziția
            </button>
            <button
              type="button"
              onClick={takePlace}
              disabled={busy}
              className="pill border border-hairline bg-white px-4 py-2 text-[12px] font-semibold uppercase tracking-wide disabled:opacity-60"
            >
              Token nou
            </button>
          </div>

          <div className="mono mt-3 space-y-1 text-[11px] leading-relaxed">
            {verdict && (
              <p className="break-words text-ink-soft">
                <span className="text-green">GET /api/queue/token</span>{" "}
                {verdict}
              </p>
            )}
            {forged && (
              <p className="break-words text-red">
                <span className="font-semibold">
                  GET /api/queue/token (payload modificat)
                </span>{" "}
                {forged}
              </p>
            )}
            <p className="break-all text-ink-soft/70">{issued.token}</p>
          </div>
        </>
      )}
    </div>
  );
}
