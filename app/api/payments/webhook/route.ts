import { inventory, payments, type PaymentRecord } from "@/lib/server/stores";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_ATTEMPTS = 3;

export async function POST(request: Request): Promise<Response> {
  let body: {
    paymentId?: unknown;
    reservationId?: unknown;
    verdict?: unknown;
  } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch {
    body = {};
  }

  const paymentId = typeof body.paymentId === "string" ? body.paymentId : "";
  const reservationId =
    typeof body.reservationId === "string" ? body.reservationId : "";
  const verdict = body.verdict === "authorized" ? "authorized" : "failed";

  if (!paymentId || !reservationId) {
    return Response.json(
      { reason: "paymentId și reservationId sunt obligatorii" },
      { status: 400 },
    );
  }

  const known = payments.get(paymentId);
  // Idempotent pe paymentId: un verdict final nu se mai aplica a doua oara,
  // oricate retry-uri trimite procesatorul.
  if (known && (known.state === "captured" || known.state === "released")) {
    return Response.json({ ...known, replayed: true });
  }

  const attempt = (known?.attempt ?? 0) + 1;
  const now = Date.now();
  let record: PaymentRecord;

  if (verdict === "authorized") {
    const hold = inventory.confirm(reservationId, now);
    record = {
      paymentId,
      attempt,
      state: hold ? "captured" : "released",
      backoffMs: null,
      detail: hold
        ? `${hold.tickets} bilete confirmate, stocul a scăzut o singură dată`
        : "holdul expirase, nu mai era nimic de confirmat",
    };
  } else if (attempt < MAX_ATTEMPTS) {
    record = {
      paymentId,
      attempt,
      state: "retry_scheduled",
      backoffMs: 2 ** attempt * 1000,
      detail:
        "retry cu aceeași cheie: reluarea nu creează o comandă nouă, biletele rămân în hold",
    };
  } else {
    inventory.release(reservationId, now);
    record = {
      paymentId,
      attempt,
      state: "released",
      backoffMs: null,
      detail: `eșec definitiv după ${MAX_ATTEMPTS} încercări: rezervarea s-a eliberat, biletele s-au întors în vânzare`,
    };
  }

  payments.set(paymentId, record);
  return Response.json({ ...record, replayed: false });
}

export async function GET(): Promise<Response> {
  return Response.json({
    payments: [...payments.values()],
    inventory: inventory.snapshot(Date.now()),
  });
}
