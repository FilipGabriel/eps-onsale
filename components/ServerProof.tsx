"use client";

import { useState } from "react";

interface Line {
  method: string;
  path: string;
  status: number;
  detail: string;
  good: boolean;
}

interface ReserveResponse {
  reservationId?: string;
  tickets?: number;
  deduplicated?: boolean;
  available?: number;
  reason?: string;
  expiresAt?: number;
}

interface WebhookResponse {
  paymentId: string;
  state: string;
  attempt: number;
  backoffMs: number | null;
  replayed: boolean;
  detail: string;
}

function newKey(): string {
  const maybe = globalThis.crypto as { randomUUID?: () => string } | undefined;
  return maybe?.randomUUID?.() ?? `key-${Date.now().toString(36)}`;
}

export function ServerProof() {
  const [lines, setLines] = useState<Line[]>([]);
  const [key, setKey] = useState<string | null>(null);
  const [reservationId, setReservationId] = useState<string | null>(null);
  const [paymentId, setPaymentId] = useState<string | null>(null);

  const push = (line: Line) => setLines((prev) => [line, ...prev].slice(0, 12));

  const reserve = async (reuseKey: boolean) => {
    const idempotencyKey = reuseKey && key ? key : newKey();
    if (!reuseKey) setKey(idempotencyKey);
    const response = await fetch("/api/inventory/reserve", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify({ eventId: "nibiru-2027", tickets: 2 }),
    });
    const data = (await response.json()) as ReserveResponse;
    if (data.reservationId) setReservationId(data.reservationId);
    push({
      method: "POST",
      path: "/api/inventory/reserve",
      status: response.status,
      detail: data.reservationId
        ? `${data.deduplicated ? "DEDUPLICAT, stocul nu a scăzut a doua oară" : "rezervare nouă"} · ${data.reservationId} · disponibil ${data.available}`
        : (data.reason ?? "eroare"),
      good: response.ok && !data.reason,
    });
  };

  const webhook = async (verdict: "authorized" | "failed") => {
    if (!reservationId) return;
    const id = paymentId ?? `pay_${newKey().slice(0, 8)}`;
    setPaymentId(id);
    const response = await fetch("/api/payments/webhook", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ paymentId: id, reservationId, verdict }),
    });
    const data = (await response.json()) as WebhookResponse;
    push({
      method: "POST",
      path: "/api/payments/webhook",
      status: response.status,
      detail: `${data.state}${data.replayed ? " (REJUCAT, fără a doua încasare)" : ""} · încercarea ${data.attempt}${data.backoffMs ? ` · retry în ${data.backoffMs}ms` : ""} · ${data.detail}`,
      good: data.state !== "released",
    });
  };

  return (
    <div className="rounded-[24px] border border-hairline bg-paper p-4 sm:p-6">
      <p className="mono text-[10px] uppercase tracking-[0.12em] text-ink-soft">
        cod real de server, nu mock în client
      </p>
      <h3 className="display mt-1 text-2xl sm:text-3xl">
        Stoc și plată, pe rute adevărate
      </h3>
      <p className="mt-2 max-w-2xl text-[14px] text-ink-soft">
        Rezervarea trece prin <span className="mono">Idempotency-Key</span>.
        Aceeași cheie trimisă de două ori întoarce aceeași rezervare, nu una
        nouă, și stocul nu scade a doua oară. Webhook-ul de plată e idempotent
        pe <span className="mono">paymentId</span>, cu retry și backoff
        exponențial; la eșec definitiv eliberează rezervarea.
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => reserve(false)}
          className="pill bg-navy px-5 py-2.5 text-[12px] font-bold uppercase tracking-wide text-white"
        >
          Rezervă 2 bilete
        </button>
        <button
          type="button"
          onClick={() => reserve(true)}
          disabled={!key}
          className="pill border-2 border-navy/50 px-5 py-2.5 text-[12px] font-bold uppercase tracking-wide text-navy disabled:opacity-40"
        >
          Trimite dublura (aceeași cheie)
        </button>
        <button
          type="button"
          onClick={() => webhook("failed")}
          disabled={!reservationId}
          className="pill border-2 border-red/60 px-5 py-2.5 text-[12px] font-bold uppercase tracking-wide text-red disabled:opacity-40"
        >
          Plata a căzut
        </button>
        <button
          type="button"
          onClick={() => webhook("authorized")}
          disabled={!reservationId}
          className="pill border border-hairline px-5 py-2.5 text-[12px] font-semibold uppercase tracking-wide disabled:opacity-40"
        >
          Plata a trecut
        </button>
      </div>

      <div className="mono mt-4 max-h-56 overflow-y-auto rounded-[16px] bg-console p-3 text-[11px] leading-relaxed text-console-ink">
        {lines.length === 0 ? (
          <p className="text-console-soft">
            apasă un buton: fiecare linie e un răspuns venit de la server
          </p>
        ) : (
          lines.map((line, index) => (
            <p key={index} className="break-words">
              <span className={line.good ? "text-green" : "text-red"}>
                {line.status}
              </span>{" "}
              <span className="text-console-soft">
                {line.method} {line.path}
              </span>{" "}
              {line.detail}
            </p>
          ))
        )}
      </div>
    </div>
  );
}
