"use client";

import Link from "next/link";
import { useState } from "react";
import { Chip, ICE, MONO, PINK, TopBar } from "@/components/nb/bits";
import { useFan } from "@/components/SimProvider";
import { formatNumber } from "@/lib/format";

const N = 25;

function seeded(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let x = Math.imul(s ^ (s >>> 15), 1 | s);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function hashOf(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0 || 1;
}

/** Cod de demonstrație: matrice deterministă cu pătratele de reper în colțuri. */
function qrPath(code: string): string {
  const random = seeded(hashOf(code));
  const origins = [
    [0, 0],
    [N - 7, 0],
    [0, N - 7],
  ];
  let d = "";
  for (let y = 0; y < N; y += 1) {
    for (let x = 0; x < N; x += 1) {
      let on: boolean | null = null;
      for (const [ox, oy] of origins) {
        const lx = x - ox;
        const ly = y - oy;
        if (lx >= -1 && lx <= 7 && ly >= -1 && ly <= 7) {
          const inside = lx >= 0 && lx <= 6 && ly >= 0 && ly <= 6;
          on =
            inside &&
            (lx === 0 ||
              lx === 6 ||
              ly === 0 ||
              ly === 6 ||
              (lx >= 2 && lx <= 4 && ly >= 2 && ly <= 4));
        }
      }
      if (on === null) on = random() > 0.52;
      if (on) d += `M${x},${y}h1v1h-1z`;
    }
  }
  return d;
}

const PASS_MASK =
  "radial-gradient(circle at 0 400px,transparent 15px,#000 15.5px) left/51% 100% no-repeat,radial-gradient(circle at 100% 400px,transparent 15px,#000 15.5px) right/51% 100% no-repeat";

const ACTIONS = [
  {
    id: "wallet",
    label: "ADAUGĂ ÎN WALLET",
    primary: true,
    detail:
      "Pasul emite un token nou, legat de dispozitiv. Biletul rămâne valid și fără semnal: scannerul de la poartă verifică semnătura local.",
  },
  {
    id: "pdf",
    label: "DESCARCĂ PDF",
    primary: false,
    detail:
      "PDF-ul e doar o reprezentare. Dreptul stă pe server, deci o copie printată de două ori nu înseamnă două intrări.",
  },
  {
    id: "transfer",
    label: "TRANSFERĂ UN BILET",
    primary: false,
    detail:
      "Biletul pleacă pe alt cont cu un token nou, iar cel vechi se invalidează în aceeași tranzacție. Revânzarea se face doar prin platformă, la maximum prețul plătit plus 10%.",
  },
];

export default function TicketPage() {
  const { fan, sim, restart } = useFan();
  const [open, setOpen] = useState<string | null>(null);

  if (fan.stage !== "ticket" || !fan.orderId) {
    return (
      <div className="nb-root">
        <div style={{ padding: "40px 0 100px" }}>
          <div className="nb-screen">
            <TopBar step={4} chip={<Chip tone="neutral">FĂRĂ BILET EMIS</Chip>} />
            <div style={{ padding: "clamp(28px,6vw,96px) clamp(16px,6vw,96px) clamp(40px,8vw,120px)", minHeight: 320 }}>
              <div
                className="nb-h1-ticket"
                style={{
                  fontWeight: 800,
                  fontStretch: "125%",
                  lineHeight: 0.92,
                  letterSpacing: "-.03em",
                }}
              >
                NU AI ÎNCĂ
                <br />
                UN BILET<span style={{ color: PINK }}>.</span>
              </div>
              <p
                style={{
                  margin: "24px 0 0",
                  maxWidth: 560,
                  fontSize: 19,
                  lineHeight: 1.5,
                  color: "#C9C3DB",
                }}
              >
                Biletul se emite după plată. Fluxul complet: eveniment → sala de
                așteptare → checkout → bilet.
              </p>
              <Link
                href="/"
                className={MONO}
                style={{
                  marginTop: 36,
                  display: "inline-flex",
                  alignItems: "center",
                  height: 56,
                  padding: "0 26px",
                  borderRadius: 999,
                  background: PINK,
                  color: "#fff",
                  textDecoration: "none",
                  fontSize: 12,
                  letterSpacing: ".12em",
                  textTransform: "uppercase",
                  fontWeight: 700,
                }}
              >
                Începe de la eveniment
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const code = `NB27-${fan.category.id.slice(0, 2).toUpperCase()}-${fan.orderId
    .replace(/[^a-z0-9]/gi, "")
    .slice(-7)
    .toUpperCase()}`;
  const total = fan.category.price * fan.quantity;
  const random = seeded(7);
  const particles = Array.from({ length: 22 }, (_, i) => {
    const size = 2 + random() * 4;
    const color = i % 3 === 0 ? ICE : PINK;
    return {
      key: i,
      left: random() * 1000,
      top: 600 + random() * 420,
      size,
      color,
      duration: 6 + random() * 8,
      delay: -random() * 14,
    };
  });

  return (
    <div className="nb-root">
      <div style={{ padding: "40px 0 100px" }}>
        <div
          className="nb-screen"
          style={{
            background:
              "radial-gradient(55% 65% at 74% 55%,#1E1446 0%,#0B0914 72%)",
          }}
        >
          <div
            style={{
              position: "absolute",
              inset: 0,
              opacity: 0.7,
              backgroundImage:
                "radial-gradient(1.5px 1.5px at 8% 14%,rgba(255,255,255,.8),transparent),radial-gradient(1px 1px at 18% 82%,rgba(255,255,255,.6),transparent),radial-gradient(1px 1px at 37% 22%,rgba(255,255,255,.5),transparent),radial-gradient(1.5px 1.5px at 46% 88%,rgba(143,211,255,.8),transparent),radial-gradient(1px 1px at 64% 10%,rgba(255,255,255,.6),transparent),radial-gradient(1.5px 1.5px at 92% 18%,rgba(255,255,255,.7),transparent),radial-gradient(1px 1px at 96% 70%,rgba(255,182,220,.8),transparent),radial-gradient(1px 1px at 58% 60%,rgba(255,255,255,.4),transparent)",
            }}
          />
          <TopBar
            step={4}
            chip={
              <Chip tone="ice">
                <span style={{ fontWeight: 700 }}>✓</span>COMANDĂ CONFIRMATĂ
              </Chip>
            }
          />

          <div className="nb-ticket-grid" style={{ position: "relative" }}>
            <div style={{ position: "relative", zIndex: 2 }}>
              <div
                className={MONO}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "8px 14px",
                  borderRadius: 999,
                  background: "rgba(143,211,255,.1)",
                  boxShadow: "inset 0 0 0 1px rgba(143,211,255,.35)",
                  fontSize: 12,
                  letterSpacing: ".14em",
                  textTransform: "uppercase",
                  color: ICE,
                }}
              >
                Plată confirmată · {formatNumber(total)} lei
              </div>
              <div
                className="nb-h1-ticket"
                style={{
                  marginTop: 32,
                  fontWeight: 800,
                  fontStretch: "125%",
                  lineHeight: 0.92,
                  letterSpacing: "-.03em",
                }}
              >
                <div>EȘTI</div>
                <div>
                  ÎNĂUNTRU<span style={{ color: PINK }}>.</span>
                </div>
              </div>
              <p
                className="nb-lead"
                style={{
                  margin: "28px 0 0",
                  maxWidth: 520,
                  lineHeight: 1.5,
                  color: "#D6D1E6",
                }}
              >
                {fan.quantity}{" "}
                {fan.quantity === 1 ? "bilet" : "bilete"} {fan.category.label}{" "}
                pentru Promenada Nibiru 2027. Le ai în cont, pe email și — cu un
                tap — în Wallet.
              </p>

              <div
                style={{
                  marginTop: 40,
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 12,
                }}
              >
                {ACTIONS.map((action) => (
                  <button
                    key={action.id}
                    type="button"
                    onClick={() => setOpen(open === action.id ? null : action.id)}
                    className={action.primary ? undefined : "nb-ghost"}
                    style={{
                      height: 64,
                      padding: action.primary ? "0 30px" : "0 26px",
                      borderRadius: 999,
                      border: "none",
                      fontFamily: "inherit",
                      display: "flex",
                      alignItems: "center",
                      gap: 12,
                      fontSize: 15,
                      fontWeight: 800,
                      fontStretch: "115%",
                      letterSpacing: ".04em",
                      cursor: "pointer",
                      background: action.primary ? "#F4F1FA" : "transparent",
                      color: action.primary ? "#0B0914" : "#F4F1FA",
                      boxShadow: action.primary
                        ? "0 18px 40px -12px rgba(244,241,250,.35)"
                        : "inset 0 0 0 1px rgba(255,255,255,.22)",
                    }}
                  >
                    {action.primary && (
                      <span
                        style={{
                          width: 18,
                          height: 14,
                          borderRadius: 4,
                          background: "#0B0914",
                          boxShadow: "inset 0 -5px 0 #FF2D95",
                        }}
                      />
                    )}
                    {action.label}
                  </button>
                ))}
              </div>

              {open && (
                <div
                  className={MONO}
                  style={{
                    marginTop: 20,
                    maxWidth: 520,
                    padding: 18,
                    borderRadius: 18,
                    background: "rgba(255,255,255,.04)",
                    boxShadow: "inset 0 0 0 1px rgba(255,255,255,.1)",
                    fontSize: 13,
                    lineHeight: 1.6,
                    color: "#C9C3DB",
                  }}
                >
                  {ACTIONS.find((action) => action.id === open)?.detail}
                </div>
              )}

              <div
                className={MONO}
                style={{
                  marginTop: 28,
                  fontSize: 12,
                  letterSpacing: ".12em",
                  textTransform: "uppercase",
                  color: "#8E87A8",
                }}
              >
                Comanda {code} · vândute în simulare:{" "}
                {formatNumber(sim.state.soldTickets)} bilete
              </div>
              <button
                type="button"
                onClick={restart}
                className={`${MONO} nb-ghost`}
                style={{
                  marginTop: 16,
                  height: 44,
                  padding: "0 20px",
                  borderRadius: 999,
                  border: "none",
                  background: "transparent",
                  boxShadow: "inset 0 0 0 1px rgba(255,255,255,.14)",
                  color: "#A9A3BE",
                  fontSize: 11,
                  letterSpacing: ".12em",
                  textTransform: "uppercase",
                  cursor: "pointer",
                }}
              >
                Reia fluxul
              </button>
            </div>

            <div className="nb-passwrap">
              <div
                className="nb-ticket-art"
                style={{
                  position: "absolute",
                  width: 1100,
                  height: 1100,
                  pointerEvents: "none",
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    borderRadius: "50%",
                    background:
                      "repeating-conic-gradient(from 0deg, rgba(255,45,149,.16) 0deg 4deg, transparent 4deg 15deg)",
                    WebkitMaskImage:
                      "radial-gradient(circle, #000 10%, transparent 62%)",
                    maskImage: "radial-gradient(circle, #000 10%, transparent 62%)",
                    animation: "nbSpin 120s linear infinite",
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    inset: 260,
                    borderRadius: "50%",
                    background:
                      "radial-gradient(circle, rgba(255,45,149,.45), rgba(110,76,255,.2) 45%, transparent 70%)",
                    filter: "blur(30px)",
                    animation: "nbGlow 5s ease-in-out infinite",
                  }}
                />
                <div
                  style={{ position: "absolute", left: 50, top: 0, width: 1000, height: 1100 }}
                >
                  {particles.map((particle) => (
                    <div
                      key={particle.key}
                      style={{
                        position: "absolute",
                        left: particle.left,
                        top: particle.top,
                        width: particle.size,
                        height: particle.size,
                        borderRadius: "50%",
                        background: particle.color,
                        boxShadow: `0 0 ${particle.size * 3}px ${particle.color}`,
                        animation: `nbRise ${particle.duration}s linear ${particle.delay}s infinite`,
                      }}
                    />
                  ))}
                </div>
              </div>

              {fan.quantity > 1 && (
                <div
                  style={{
                    position: "absolute",
                    left: "50%",
                    top: "50%",
                    width: 380,
                    height: 640,
                    margin: "-320px 0 0 -190px",
                    transform:
                      "translate(78px,18px) rotate(8deg) scale(var(--nb-pass, 1))",
                    opacity: 0.5,
                    borderRadius: 28,
                    background:
                      "linear-gradient(165deg,#2C1C68 0%,#1E1446 45%,#120C2C 100%)",
                    boxShadow: "inset 0 0 0 1px rgba(255,255,255,.12)",
                  }}
                >
                  <div
                    className={MONO}
                    style={{
                      padding: "24px 26px",
                      display: "flex",
                      justifyContent: "flex-end",
                      fontSize: 11,
                      letterSpacing: ".14em",
                      color: "#C9C3DB",
                    }}
                  >
                    BILET 2 / {fan.quantity}
                  </div>
                </div>
              )}

              <div
                style={{
                  position: "absolute",
                  left: "50%",
                  top: "50%",
                  width: 380,
                  height: 640,
                  margin: "-320px 0 0 -190px",
                  transform:
                    "rotateY(-14deg) rotateX(6deg) rotate(-2deg) scale(var(--nb-pass, 1))",
                  filter:
                    "drop-shadow(0 50px 50px rgba(0,0,0,.7)) drop-shadow(0 0 50px rgba(255,45,149,.35))",
                }}
              >
                <div
                  style={{
                    position: "relative",
                    width: 380,
                    height: 640,
                    borderRadius: 28,
                    overflow: "hidden",
                    background:
                      "linear-gradient(165deg,#2C1C68 0%,#1E1446 45%,#120C2C 100%)",
                    WebkitMask: PASS_MASK,
                    mask: PASS_MASK,
                  }}
                >
                  <div
                    style={{
                      position: "absolute",
                      right: -150,
                      top: -150,
                      width: 340,
                      height: 340,
                      borderRadius: "50%",
                      background:
                        "radial-gradient(circle at 30% 30%,#4B3396,#1E1446 55%,#140D33)",
                      boxShadow: "inset 20px 16px 50px rgba(255,45,149,.6)",
                    }}
                  />
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      borderRadius: 28,
                      boxShadow: "inset 0 0 0 1px rgba(255,255,255,.14)",
                    }}
                  />
                  <div
                    style={{
                      position: "relative",
                      padding: "24px 26px 0",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <div style={{ position: "relative", width: 20, height: 20, flex: "none" }}>
                        <div
                          style={{
                            position: "absolute",
                            inset: 2,
                            borderRadius: "50%",
                            background:
                              "radial-gradient(circle at 35% 30%,#FF8CC6,#FF2D95 45%,#6E0C43 100%)",
                          }}
                        />
                        <div
                          style={{
                            position: "absolute",
                            left: -4,
                            right: -4,
                            top: 7,
                            height: 6,
                            borderRadius: "50%",
                            border: "1.5px solid #F4F1FA",
                            transform: "rotate(-18deg)",
                          }}
                        />
                      </div>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 800,
                          fontStretch: "125%",
                          letterSpacing: ".06em",
                        }}
                      >
                        PROMENADA NIBIRU
                      </span>
                    </div>
                    <span
                      className={MONO}
                      style={{ fontSize: 11, letterSpacing: ".14em", color: "#D6D1E6" }}
                    >
                      BILET 1 / {fan.quantity}
                    </span>
                  </div>

                  <div style={{ position: "relative", padding: "34px 26px 0" }}>
                    <div
                      className={MONO}
                      style={{ fontSize: 11, letterSpacing: ".16em", color: "#C9C3DB" }}
                    >
                      14–17 AUG 2027 · COSTINEȘTI
                    </div>
                    <div
                      style={{
                        marginTop: 12,
                        fontSize: 62,
                        fontWeight: 800,
                        fontStretch: "125%",
                        lineHeight: 0.88,
                        letterSpacing: "-.02em",
                        color: PINK,
                        textShadow: "0 0 40px rgba(255,45,149,.5)",
                      }}
                    >
                      <div>NIBIRU</div>
                      <div style={{ color: "#F4F1FA" }}>2027</div>
                    </div>
                  </div>

                  <div
                    style={{
                      position: "relative",
                      padding: "28px 26px 0",
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: "16px 20px",
                    }}
                  >
                    {[
                      ["TIP", fan.category.label],
                      ["VALABIL", "4 zile"],
                      ["TITULAR", "Ioana Marin"],
                      ["INTRARE", "Poarta Nord"],
                    ].map(([label, value]) => (
                      <div key={label}>
                        <div
                          className={MONO}
                          style={{ fontSize: 10, letterSpacing: ".16em", color: "#A9A3BE" }}
                        >
                          {label}
                        </div>
                        <div style={{ marginTop: 4, fontSize: 16, fontWeight: 700 }}>
                          {value}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div
                    style={{
                      position: "absolute",
                      left: 24,
                      right: 24,
                      top: 399,
                      borderTop: "2px dashed rgba(255,255,255,.2)",
                    }}
                  />
                  <div
                    style={{
                      position: "absolute",
                      left: 26,
                      right: 26,
                      top: 426,
                      height: 186,
                      boxSizing: "border-box",
                      borderRadius: 18,
                      background: "#F4F1FA",
                      padding: 16,
                      display: "flex",
                      alignItems: "center",
                      gap: 18,
                    }}
                  >
                    <svg
                      viewBox="-1 -1 27 27"
                      width={154}
                      height={154}
                      shapeRendering="crispEdges"
                      style={{ display: "block", flex: "none" }}
                    >
                      <path d={qrPath(code)} fill="#0B0914" />
                    </svg>
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 10,
                        color: "#0B0914",
                      }}
                    >
                      <div
                        className={MONO}
                        style={{ fontSize: 10, letterSpacing: ".14em", color: "#4A4460" }}
                      >
                        ARATĂ CODUL
                        <br />
                        LA POARTĂ
                      </div>
                      <div
                        className={MONO}
                        style={{ fontSize: 11, fontWeight: 700, lineHeight: 1.4 }}
                      >
                        {code}
                      </div>
                      <div
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: "50%",
                          background:
                            "radial-gradient(circle at 35% 30%,#FF8CC6,#FF2D95 50%,#6E0C43)",
                        }}
                      />
                    </div>
                  </div>

                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      borderRadius: 28,
                      pointerEvents: "none",
                      mixBlendMode: "screen",
                      background:
                        "linear-gradient(115deg, transparent 30%, rgba(255,45,149,.28) 40%, rgba(143,211,255,.28) 47%, rgba(255,255,255,.22) 51%, transparent 62%)",
                      backgroundSize: "300% 100%",
                      backgroundPosition: "100% 0",
                      animation: "nbHolo 6s ease-in-out infinite",
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
