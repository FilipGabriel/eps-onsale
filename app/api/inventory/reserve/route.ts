import { EVENT_STOCK, inventory } from "@/lib/server/stores";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  const key = request.headers.get("idempotency-key");
  if (!key) {
    return Response.json(
      { reason: "lipsește headerul Idempotency-Key" },
      { status: 400 },
    );
  }

  let body: { tickets?: unknown; eventId?: unknown } = {};
  try {
    body = (await request.json()) as { tickets?: unknown; eventId?: unknown };
  } catch {
    body = {};
  }

  const tickets = Number.isFinite(Number(body.tickets))
    ? Math.round(Number(body.tickets))
    : 2;
  const eventId =
    typeof body.eventId === "string" ? body.eventId : "nibiru-2027";

  const result = inventory.reserve({
    key,
    eventId,
    tickets,
    now: Date.now(),
  });

  if (!result.ok) {
    return Response.json(
      {
        reason:
          result.reason === "sold_out"
            ? `stoc insuficient: mai sunt ${result.available}`
            : "cerere invalidă (1..10 bilete)",
        available: result.available,
      },
      { status: result.reason === "sold_out" ? 409 : 400 },
    );
  }

  return Response.json({
    reservationId: result.reservation.id,
    tickets: result.reservation.tickets,
    deduplicated: result.deduplicated,
    available: result.available,
    expiresAt: result.reservation.expiresAt,
    store: "MemoryInventoryStore (în producție: Redis, decrement atomic)",
  });
}

export async function GET(): Promise<Response> {
  return Response.json(inventory.snapshot(Date.now()));
}

export async function DELETE(): Promise<Response> {
  inventory.reset(EVENT_STOCK);
  return Response.json(inventory.snapshot(Date.now()));
}
