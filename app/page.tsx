"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Chip, Dot, ICE, MONO, PINK, Shine, TopBar } from "@/components/nb/bits";
import { CATEGORIES, useFan, type Category } from "@/components/SimProvider";
import { formatNumber } from "@/lib/format";

const NAMES = [
  "KOSMA",
  "VANTA BLACK",
  "SORA NOAPTE",
  "ALBATROS SISTEM",
  "DJ MERIDIAN",
  "FLUORESCENT",
  "ANA DUNĂRE",
  "HIPERION",
];

const PHASES = [
  { x0: 40, x1: 119, y: 144, price: 299, label: "EARLY BIRD", upTo: 0.2 },
  { x0: 119, x1: 198, y: 104, price: 349, label: "FAZA 1", upTo: 0.45 },
  { x0: 198, x1: 277, y: 64, price: 399, label: "FAZA 2", upTo: 0.75 },
  { x0: 277, x1: 356, y: 24, price: 449, label: "LAST CALL", upTo: 1 },
];

const STEPS_PATH = "M40,144 H119 V104 H198 V64 H277 V24 H356";

function Ring({ clip }: { clip: string }) {
  const cx = 1240;
  const cy = 450;
  const r = 560;
  return (
    <div
      style={{
        position: "absolute",
        left: cx - r,
        top: cy - r,
        width: 2 * r,
        height: 2 * r,
        transform: "rotate(-16deg) scaleY(.2)",
        clipPath: clip,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: "50%",
          border: "3px solid rgba(255,45,149,.75)",
          boxShadow:
            "0 0 60px rgba(255,45,149,.5), inset 0 0 60px rgba(255,45,149,.3)",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 60,
          borderRadius: "50%",
          border: "3px dashed rgba(143,211,255,.45)",
          animation: "nbSpin 70s linear infinite",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 130,
          borderRadius: "50%",
          border: "2px solid rgba(255,255,255,.14)",
        }}
      />
      <div
        style={{ position: "absolute", inset: 0, animation: "nbSpin 18s linear infinite" }}
      >
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: 0,
            width: 0,
            height: 0,
            animation: "nbSpinRev 18s linear infinite",
          }}
        >
          <div
            style={{
              position: "absolute",
              left: -12,
              top: -12,
              width: 24,
              height: 24,
              borderRadius: "50%",
              background: "#F4F1FA",
              boxShadow: "0 0 24px 6px rgba(143,211,255,.8)",
              transform: "scaleY(5)",
            }}
          />
        </div>
      </div>
    </div>
  );
}

function Blob({ style }: { style: React.CSSProperties }) {
  return (
    <div
      style={{
        position: "absolute",
        borderRadius: "50%",
        filter: "blur(60px)",
        pointerEvents: "none",
        ...style,
      }}
    />
  );
}

export default function EventPage() {
  const { sim, joinQueue, fan } = useFan();
  const router = useRouter();
  const [picked, setPicked] = useState<Category>(fan.category);
  const [busy, setBusy] = useState(false);

  const share = Math.min(1, sim.state.soldTickets / Math.max(1, sim.config.stock));
  const phase = PHASES.find((item) => share <= item.upTo) ?? PHASES[3];
  const next = PHASES[Math.min(PHASES.length - 1, PHASES.indexOf(phase) + 1)];
  const pinX = Math.max(44, Math.min(352, 40 + share * 316));

  const buy = async () => {
    setBusy(true);
    try {
      await joinQueue(picked);
      router.push("/coada");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="nb-root">
      <div style={{ padding: "40px 0 100px" }}>
        <div className="nb-screen">
          <TopBar
            step={1}
            chip={
              <Chip tone="neutral">
                <Dot />
                ON-SALE LIVE
              </Chip>
            }
          />

          <div className="nb-pad">
            <Link
              href="/evenimente"
              className="ev-promo"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 24,
                flexWrap: "wrap",
                marginBottom: 24,
                padding: "clamp(18px, 2.4vw, 28px) clamp(18px, 2.6vw, 32px)",
                borderRadius: 24,
                textDecoration: "none",
                color: "#F4F1FA",
                background:
                  "radial-gradient(70% 120% at 100% 0%, rgba(143,211,255,.14), transparent 60%), radial-gradient(60% 120% at 0% 100%, rgba(255,45,149,.18), transparent 60%), #110D1E",
                boxShadow: "inset 0 0 0 1px rgba(255,255,255,.1)",
                transition: "box-shadow .25s",
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div
                  className={MONO}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    fontSize: 11,
                    letterSpacing: ".18em",
                    textTransform: "uppercase",
                    color: "#FF7AC0",
                  }}
                >
                  <Dot />
                  EPS · platforma, nu doar festivalul ăsta
                </div>
                <div
                  style={{
                    marginTop: 12,
                    fontSize: "clamp(24px, 3.2vw, 40px)",
                    fontWeight: 800,
                    fontStretch: "125%",
                    lineHeight: 1,
                    letterSpacing: "-.02em",
                  }}
                >
                  EXPLOREAZĂ TOATE EVENIMENTELE
                </div>
                <div
                  style={{
                    marginTop: 10,
                    maxWidth: 620,
                    fontSize: 15,
                    lineHeight: 1.5,
                    color: "#C9C3DB",
                  }}
                >
                  18 evenimente din vara 2027, căutare în limbaj natural, hartă
                  live a cererii, calendar și cumpărare în grup.
                </div>
              </div>
              <span
                style={{
                  position: "relative",
                  overflow: "hidden",
                  height: 60,
                  padding: "0 26px",
                  borderRadius: 999,
                  background: PINK,
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  fontSize: 15,
                  fontWeight: 800,
                  fontStretch: "115%",
                  letterSpacing: ".04em",
                  color: "#fff",
                  whiteSpace: "nowrap",
                  boxShadow:
                    "0 20px 50px -16px rgba(255,45,149,.75), inset 0 1px 0 rgba(255,255,255,.35)",
                }}
              >
                <Shine />
                <span style={{ position: "relative" }}>VEZI TOATE EVENIMENTELE</span>
                <span style={{ position: "relative", fontSize: 18 }}>→</span>
              </span>
            </Link>
            <div
              className="nb-hero"
              style={{
                position: "relative",
                borderRadius: 32,
                overflow: "hidden",
                background:
                  "linear-gradient(160deg,#1E1446 0%,#150F33 50%,#0D0A1C 100%)",
                boxShadow: "inset 0 0 0 1px rgba(255,255,255,.08)",
              }}
            >
              <div className="nb-hero-art">
              <Blob
                style={{
                  left: -160,
                  top: -220,
                  width: 620,
                  height: 620,
                  background:
                    "radial-gradient(circle, rgba(255,45,149,.55), transparent 65%)",
                  animation: "nbDrift1 16s ease-in-out infinite alternate",
                }}
              />
              <Blob
                style={{
                  left: 380,
                  top: 260,
                  width: 700,
                  height: 520,
                  background:
                    "radial-gradient(circle, rgba(110,76,255,.42), transparent 65%)",
                  animation: "nbDrift2 20s ease-in-out infinite alternate",
                }}
              />
              <Blob
                style={{
                  left: 900,
                  top: -200,
                  width: 520,
                  height: 420,
                  background:
                    "radial-gradient(circle, rgba(143,211,255,.2), transparent 65%)",
                  animation:
                    "nbDrift1 24s ease-in-out infinite alternate-reverse",
                }}
              />
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  backgroundImage:
                    "radial-gradient(rgba(255,255,255,.1) 1px,transparent 1.2px)",
                  backgroundSize: "26px 26px",
                  WebkitMaskImage: "linear-gradient(90deg,#000,transparent 70%)",
                  maskImage: "linear-gradient(90deg,#000,transparent 70%)",
                  opacity: 0.6,
                }}
              />
              <Ring clip="inset(0 0 50% 0)" />
              <div
                style={{
                  position: "absolute",
                  left: 860,
                  top: 70,
                  width: 760,
                  height: 760,
                  borderRadius: "50%",
                  background:
                    "radial-gradient(circle at 30% 26%,#4B3396 0%,#271A62 26%,#140D33 55%,#0B0914 78%)",
                  boxShadow:
                    "inset 28px 22px 70px rgba(255,45,149,.55),inset 6px 4px 14px rgba(255,170,214,.35),-60px -30px 180px rgba(255,45,149,.25)",
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    borderRadius: "50%",
                    background:
                      "repeating-linear-gradient(-16deg,rgba(255,255,255,.035) 0 3px,transparent 3px 26px)",
                  }}
                />
              </div>
              <Ring clip="inset(50% 0 0 0)" />
              </div>

              <div
                className="nb-hero-body"
                style={{
                  position: "relative",
                  zIndex: 2,
                  height: "100%",
                  boxSizing: "border-box",
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <div
                  className={MONO}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 18,
                    fontSize: 12,
                    letterSpacing: ".16em",
                    textTransform: "uppercase",
                  }}
                >
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 10,
                      padding: "8px 14px 8px 12px",
                      borderRadius: 999,
                      background: "rgba(255,45,149,.14)",
                      border: "1px solid rgba(255,45,149,.45)",
                      color: "#FF7AC0",
                    }}
                  >
                    <Dot />
                    On-sale deschis
                  </span>
                  <span style={{ color: "#D6D1E6" }}>
                    14–17 august 2027 · Costinești
                  </span>
                </div>
                <div
                  className="nb-h1-hero"
                  style={{
                    marginTop: "auto",
                    fontWeight: 800,
                    fontStretch: "125%",
                    lineHeight: 0.86,
                    letterSpacing: "-.025em",
                  }}
                >
                  <div style={{ textShadow: "0 10px 60px rgba(11,9,20,.6)" }}>
                    PROMENADA
                  </div>
                  <div
                    style={{
                      color: PINK,
                      textShadow: "0 0 80px rgba(255,45,149,.45)",
                    }}
                  >
                    NIBIRU 2027
                  </div>
                </div>
                <p
                  className="nb-lead"
                  style={{
                    margin: "36px 0 0",
                    maxWidth: 540,
                    lineHeight: 1.5,
                    color: "#D6D1E6",
                  }}
                >
                  Patru zile, cinci scene, 40.000 de bilete. Intri într-o sală de
                  așteptare cu poziție reală, nu într-un spinner.
                </p>
              </div>
            </div>

            <div
              style={{
                marginTop: 24,
                borderRadius: 28,
                background: "#110D1E",
                boxShadow: "inset 0 0 0 1px rgba(255,255,255,.07)",
                overflow: "hidden",
              }}
            >
              <div
                className={MONO}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "22px 32px 0",
                  fontSize: 12,
                  letterSpacing: ".16em",
                  textTransform: "uppercase",
                  color: "#8E87A8",
                }}
              >
                <span>Line-up</span>
                <span style={{ color: "#FF6DB4" }}>+40 de nume →</span>
              </div>
              <div
                style={{
                  padding: "20px 0 28px",
                  WebkitMaskImage:
                    "linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent)",
                  maskImage:
                    "linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 40,
                    paddingRight: 40,
                    width: "max-content",
                    animation: "nbMarquee 48s linear infinite",
                  }}
                >
                  {[...NAMES, ...NAMES].map((name, index) => (
                    <div
                      key={`${name}-${index}`}
                      style={{ display: "flex", alignItems: "center", gap: 40 }}
                    >
                      <span
                        className="nb-marquee-name"
                        style={{
                          fontWeight: 800,
                          fontStretch: "125%",
                          letterSpacing: "-.01em",
                          lineHeight: 1,
                          whiteSpace: "nowrap",
                          color: index % 2 ? "transparent" : "#F4F1FA",
                          WebkitTextStroke:
                            index % 2 ? "1.5px rgba(244,241,250,.75)" : "0",
                        }}
                      >
                        {name}
                      </span>
                      <span
                        style={{
                          width: 14,
                          height: 14,
                          flex: "none",
                          background: PINK,
                          transform: "rotate(45deg)",
                          boxShadow: "0 0 20px rgba(255,45,149,.9)",
                        }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="nb-grid-main" style={{ marginTop: 24 }}>
              <div
                style={{
                  borderRadius: 28,
                  background: "#110D1E",
                  boxShadow: "inset 0 0 0 1px rgba(255,255,255,.07)",
                  padding: "clamp(20px, 3vw, 36px)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 20,
                  }}
                >
                  <div className="nb-h2" style={{ fontWeight: 800, fontStretch: "125%", letterSpacing: "-.01em" }}>
                    ALEGE BILETUL
                  </div>
                  <div
                    className={MONO}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      padding: "8px 14px",
                      borderRadius: 999,
                      background: "rgba(143,211,255,.1)",
                      boxShadow: "inset 0 0 0 1px rgba(143,211,255,.3)",
                      fontSize: 12,
                      letterSpacing: ".12em",
                      textTransform: "uppercase",
                      color: ICE,
                    }}
                  >
                    <Dot color={ICE} />
                    {phase.label} activ
                  </div>
                </div>

                <div
                  style={{
                    marginTop: 26,
                    display: "flex",
                    flexDirection: "column",
                    gap: 12,
                  }}
                >
                  {CATEGORIES.map((category) => {
                    const active = picked.id === category.id;
                    return (
                      <div
                        key={category.id}
                        className={active ? undefined : "nb-tier"}
                        onClick={() => setPicked(category)}
                        style={{
                          display: "grid",
                          gridTemplateColumns: "24px minmax(0,1fr) auto",
                          alignItems: "center",
                          gap: 22,
                          padding: "clamp(18px, 2.4vw, 26px) clamp(16px, 2.4vw, 28px)",
                          borderRadius: 22,
                          cursor: "pointer",
                          background: active
                            ? "linear-gradient(90deg,rgba(255,45,149,.2),rgba(255,45,149,.04) 70%)"
                            : "rgba(255,255,255,.025)",
                          boxShadow: active
                            ? "inset 0 0 0 1.5px #FF2D95,0 24px 60px -24px rgba(255,45,149,.6)"
                            : "inset 0 0 0 1px rgba(255,255,255,.1)",
                        }}
                      >
                        <span
                          style={{
                            width: 24,
                            height: 24,
                            borderRadius: "50%",
                            boxShadow: active
                              ? "inset 0 0 0 2px #FF2D95"
                              : "inset 0 0 0 2px rgba(255,255,255,.25)",
                            display: "grid",
                            placeItems: "center",
                          }}
                        >
                          {active && (
                            <span
                              style={{
                                width: 12,
                                height: 12,
                                borderRadius: "50%",
                                background: PINK,
                                boxShadow: "0 0 12px #FF2D95",
                              }}
                            />
                          )}
                        </span>
                        <div>
                          <div
                            className="nb-tier-name"
                            style={{
                              fontWeight: 800,
                              fontStretch: "115%",
                              textTransform: "uppercase",
                            }}
                          >
                            {category.label}
                          </div>
                          <div
                            className={MONO}
                            style={{
                              marginTop: 6,
                              fontSize: 13,
                              color: active ? "#D6D1E6" : "#A9A3BE",
                            }}
                          >
                            {category.note}
                          </div>
                        </div>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "baseline",
                            gap: 6,
                          }}
                        >
                          <span
                            className="nb-tier-price"
                            style={{
                              fontWeight: 800,
                              fontStretch: "115%",
                              letterSpacing: "-.02em",
                            }}
                          >
                            {category.price}
                          </span>
                          <span
                            className={MONO}
                            style={{
                              fontSize: 13,
                              color: active ? "#D6D1E6" : "#A9A3BE",
                            }}
                          >
                            LEI
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={buy}
                  disabled={busy}
                  style={{
                    marginTop: 28,
                    position: "relative",
                    overflow: "hidden",
                    height: 76,
                    width: "100%",
                    border: "none",
                    fontFamily: "inherit",
                    borderRadius: 999,
                    background: PINK,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 14,
                    fontSize: 19,
                    fontWeight: 800,
                    fontStretch: "115%",
                    letterSpacing: ".03em",
                    color: "#fff",
                    boxShadow:
                      "0 24px 60px -16px rgba(255,45,149,.75),inset 0 1px 0 rgba(255,255,255,.35)",
                    cursor: "pointer",
                  }}
                >
                  <Shine />
                  <span style={{ position: "relative" }}>
                    INTRĂ ÎN SALA DE AȘTEPTARE
                  </span>
                  <span style={{ position: "relative", fontSize: 22 }}>→</span>
                </button>
                <div
                  className={MONO}
                  style={{
                    marginTop: 14,
                    textAlign: "center",
                    fontSize: 12,
                    letterSpacing: ".12em",
                    textTransform: "uppercase",
                    color: "#8E87A8",
                  }}
                >
                  Locul tău se fixează la click · refresh-ul nu te mută
                </div>
              </div>

              <div
                style={{
                  borderRadius: 28,
                  background:
                    "radial-gradient(120% 80% at 100% 0%,rgba(143,211,255,.1),transparent 60%),#110D1E",
                  boxShadow: "inset 0 0 0 1px rgba(255,255,255,.07)",
                  padding: "clamp(20px, 2.8vw, 32px)",
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <div
                  className={MONO}
                  style={{
                    fontSize: 12,
                    letterSpacing: ".16em",
                    textTransform: "uppercase",
                    color: "#8E87A8",
                  }}
                >
                  Prețul urcă pe trepte
                </div>
                <div
                  style={{
                    marginTop: 10,
                    fontSize: 26,
                    fontWeight: 800,
                    fontStretch: "125%",
                    lineHeight: 1.05,
                  }}
                >
                  TREAPTA: <span style={{ color: PINK }}>{phase.label}</span>
                </div>
                <div
                  style={{
                    marginTop: 20,
                    flex: 1,
                    display: "flex",
                    alignItems: "center",
                  }}
                >
                  <svg
                    viewBox="0 0 370 200"
                    width="100%"
                    style={{ overflow: "visible", display: "block" }}
                  >
                    <defs>
                      <linearGradient id="nbArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor={PINK} stopOpacity={0.32} />
                        <stop offset="1" stopColor={PINK} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    {PHASES.map((item) => (
                      <g key={item.price}>
                        <line
                          x1={40}
                          x2={356}
                          y1={item.y}
                          y2={item.y}
                          stroke="rgba(255,255,255,.08)"
                          strokeDasharray="2 4"
                        />
                        <text
                          x={30}
                          y={item.y + 3.5}
                          textAnchor="end"
                          fill="#8E87A8"
                          style={{
                            font: "500 10px var(--font-jet), monospace",
                            letterSpacing: ".06em",
                          }}
                        >
                          {item.price}
                        </text>
                      </g>
                    ))}
                    <path d={`${STEPS_PATH} V164 H40 Z`} fill="url(#nbArea)" />
                    <path
                      d={STEPS_PATH}
                      fill="none"
                      stroke="rgba(244,241,250,.6)"
                      strokeWidth={2}
                      strokeDasharray={700}
                      style={{
                        animation: "nbDraw 2.6s cubic-bezier(.6,0,.2,1) both",
                      }}
                    />
                    <path
                      d={`M${phase.x0},${phase.y} H${phase.x1}`}
                      stroke={PINK}
                      strokeWidth={4}
                      strokeLinecap="round"
                      style={{
                        filter: "drop-shadow(0 0 6px rgba(255,45,149,.9))",
                      }}
                    />
                    {PHASES.map((item) => (
                      <text
                        key={item.label}
                        x={(item.x0 + item.x1) / 2}
                        y={188}
                        textAnchor="middle"
                        fill={item.label === phase.label ? "#FF6DB4" : "#8E87A8"}
                        style={{
                          font: `${
                            item.label === phase.label ? 700 : 500
                          } 10px var(--font-jet), monospace`,
                          letterSpacing: ".06em",
                        }}
                      >
                        {item.label}
                      </text>
                    ))}
                    <circle
                      cx={pinX}
                      cy={phase.y}
                      r={6}
                      fill={PINK}
                      style={{
                        transformBox: "fill-box",
                        transformOrigin: "center",
                        animation: "nbPing 2s ease-out infinite",
                      }}
                    />
                    <circle
                      cx={pinX}
                      cy={phase.y}
                      r={6}
                      fill={PINK}
                      stroke="#110D1E"
                      strokeWidth={2}
                    />
                    <rect
                      x={pinX - 44}
                      y={phase.y - 34}
                      width={88}
                      height={20}
                      rx={10}
                      fill={PINK}
                    />
                    <text
                      x={pinX}
                      y={phase.y - 20.5}
                      textAnchor="middle"
                      fill="#fff"
                      style={{
                        font: "700 10px var(--font-jet), monospace",
                        letterSpacing: ".06em",
                      }}
                    >
                      TU EȘTI AICI
                    </text>
                  </svg>
                </div>
                <div
                  className={MONO}
                  style={{
                    marginTop: 20,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "baseline",
                    fontSize: 12,
                    letterSpacing: ".1em",
                    textTransform: "uppercase",
                    color: "#8E87A8",
                  }}
                >
                  <span>Bilete rămase</span>
                  <span
                    style={{
                      color: "#F4F1FA",
                      fontSize: 14,
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {formatNumber(sim.state.stockRemaining)} /{" "}
                    {formatNumber(sim.config.stock)}
                  </span>
                </div>
                <div
                  style={{
                    marginTop: 10,
                    height: 6,
                    borderRadius: 99,
                    background: "rgba(255,255,255,.08)",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${
                        (sim.state.stockRemaining /
                          Math.max(1, sim.config.stock)) *
                        100
                      }%`,
                      height: "100%",
                      borderRadius: 99,
                      background: "linear-gradient(90deg,#FF2D95,#FF8CC6)",
                      boxShadow: "0 0 12px rgba(255,45,149,.6)",
                    }}
                  />
                </div>
                <div
                  className={MONO}
                  style={{
                    marginTop: 14,
                    fontSize: 13,
                    lineHeight: 1.55,
                    color: "#A9A3BE",
                  }}
                >
                  Următoarea treaptă: {next.price} lei. Prețul se mută singur pe
                  măsură ce se vinde stocul.
                </div>
              </div>
            </div>

            <div
              style={{
                marginTop: 56,
                fontSize: 22,
                fontWeight: 800,
                fontStretch: "125%",
              }}
            >
              CUM FUNCȚIONEAZĂ ON-SALE-UL
            </div>
            <div className="nb-grid-4" style={{ marginTop: 20 }}>
              {[
                [
                  "01 · INTRI",
                  "Primești un loc în coadă, fixat în momentul în care apeși.",
                ],
                [
                  "02 · AȘTEPȚI",
                  "Sala te admite în ritm, strict în ordinea intrării.",
                ],
                [
                  "03 · REZERVI",
                  "La admitere, biletele ies din stoc și sunt ținute pe numele tău 8 minute.",
                ],
                [
                  "04 · PLĂTEȘTI",
                  "O singură dată — chiar dacă apeși de două ori pe buton.",
                ],
              ].map(([label, text]) => (
                <div
                  key={label}
                  style={{
                    paddingTop: 20,
                    borderTop: "1px solid rgba(255,255,255,.12)",
                  }}
                >
                  <div
                    className={MONO}
                    style={{
                      fontSize: 12,
                      letterSpacing: ".14em",
                      color: "#FF6DB4",
                    }}
                  >
                    {label}
                  </div>
                  <div
                    style={{
                      marginTop: 10,
                      fontSize: 16,
                      lineHeight: 1.5,
                      color: "#C9C3DB",
                    }}
                  >
                    {text}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
