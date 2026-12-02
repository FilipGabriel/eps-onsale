import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SECRET =
  process.env.QUEUE_SECRET ?? "dev-secret-eps-onsale-nu-folosi-in-productie";

interface TokenPayload {
  position: number;
  issuedAt: number;
  eventId: string;
  nonce: string;
}

function sign(encoded: string): string {
  return createHmac("sha256", SECRET).update(encoded).digest("base64url");
}

function encode(payload: TokenPayload): string {
  return Buffer.from(JSON.stringify(payload)).toString("base64url");
}

function constantTimeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export async function POST(request: Request): Promise<Response> {
  let body: { position?: unknown; eventId?: unknown } = {};
  try {
    body = (await request.json()) as { position?: unknown; eventId?: unknown };
  } catch {
    body = {};
  }

  const rawPosition = Number(body.position);
  const position = Number.isFinite(rawPosition)
    ? Math.max(1, Math.min(5_000_000, Math.round(rawPosition)))
    : 1;
  const eventId =
    typeof body.eventId === "string" && body.eventId.length <= 64
      ? body.eventId
      : "nibiru-2027";

  const payload: TokenPayload = {
    position,
    issuedAt: Date.now(),
    eventId,
    nonce: randomBytes(9).toString("base64url"),
  };
  const encoded = encode(payload);

  return Response.json({
    token: `${encoded}.${sign(encoded)}`,
    payload,
    algorithm: "HMAC-SHA256",
    secretSource: process.env.QUEUE_SECRET ? "QUEUE_SECRET" : "fallback de dev",
  });
}

export async function GET(request: Request): Promise<Response> {
  const token = new URL(request.url).searchParams.get("t");
  if (!token) {
    return Response.json(
      { ok: false, reason: "lipsește parametrul t" },
      { status: 400 },
    );
  }

  const [encoded, signature] = token.split(".");
  if (!encoded || !signature) {
    return Response.json(
      { ok: false, reason: "token malformat" },
      { status: 400 },
    );
  }

  if (!constantTimeEqual(sign(encoded), signature)) {
    return Response.json(
      {
        ok: false,
        reason: "semnătură invalidă: payload modificat, poziție respinsă",
      },
      { status: 401 },
    );
  }

  let payload: TokenPayload;
  try {
    payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    ) as TokenPayload;
  } catch {
    return Response.json(
      { ok: false, reason: "payload necitibil" },
      { status: 400 },
    );
  }

  return Response.json({
    ok: true,
    position: payload.position,
    eventId: payload.eventId,
    ageMs: Date.now() - payload.issuedAt,
  });
}
