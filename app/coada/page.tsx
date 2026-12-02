"use client";

import Link from "next/link";
import { Chip, Dot, ICE, MONO, PINK, TopBar } from "@/components/nb/bits";
import { useFan } from "@/components/SimProvider";
import { formatNumber } from "@/lib/format";

const R_TRACK = 262;
const C_TRACK = 2 * Math.PI * R_TRACK;

function Dial({ progress }: { progress: number }) {
  const prog = Math.max(0, Math.min(1, progress));
  const ticks = Array.from({ length: 120 }, (_, i) => {
    const a = (i / 120) * 2 * Math.PI - Math.PI / 2;
    const major = i % 10 === 0;
    const r1 = major ? 290 : 298;
    const r2 = 310;
    const on = i / 120 <= prog;
    return (
      <line
        key={i}
        x1={380 + r1 * Math.cos(a)}
        y1={380 + r1 * Math.sin(a)}
        x2={380 + r2 * Math.cos(a)}
        y2={380 + r2 * Math.sin(a)}
        stroke={on ? PINK : "rgba(255,255,255,.16)"}
        strokeWidth={major ? 2.5 : 1.5}
        strokeLinecap="round"
      />
    );
  });
  const ma = prog * 2 * Math.PI - Math.PI / 2;

  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <div
        style={{
          position: "absolute",
          inset: "19.7%",
          borderRadius: "50%",
          background:
            "radial-gradient(circle, rgba(255,45,149,.22), transparent 70%)",
          animation: "nbGlow 4s ease-in-out infinite",
        }}
      />
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: "14.5%",
            top: "14.5%",
            width: "71%",
            height: "71%",
            borderRadius: "50%",
            border: "1px solid rgba(255,45,149,.45)",
            animation: `nbRipple 4.8s ease-out ${i * 1.6}s infinite`,
            opacity: 0,
          }}
        />
      ))}
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: "50%",
          border: "1px dashed rgba(143,211,255,.25)",
          animation: "nbSpin 120s linear infinite",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          animation: "nbSpin 22s linear infinite",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: -5,
            width: 10,
            height: 10,
            marginLeft: -5,
            borderRadius: "50%",
            background: ICE,
            boxShadow: "0 0 16px 4px rgba(143,211,255,.7)",
          }}
        />
      </div>
      <svg
        viewBox="0 0 760 760"
        width="100%"
        height="100%"
        style={{ position: "absolute", inset: 0, overflow: "visible" }}
      >
        <defs>
          <linearGradient id="nbQ" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={PINK} />
            <stop offset=".6" stopColor="#FF8CC6" />
            <stop offset="1" stopColor={ICE} />
          </linearGradient>
        </defs>
        {ticks}
        <circle
          cx={380}
          cy={380}
          r={232}
          fill="none"
          stroke="rgba(255,255,255,.05)"
        />
        <circle
          cx={380}
          cy={380}
          r={R_TRACK}
          fill="none"
          stroke="rgba(255,255,255,.07)"
          strokeWidth={10}
        />
        <circle
          cx={380}
          cy={380}
          r={R_TRACK}
          fill="none"
          stroke="url(#nbQ)"
          strokeWidth={10}
          strokeLinecap="round"
          strokeDasharray={`${C_TRACK * prog} ${C_TRACK}`}
          transform="rotate(-90 380 380)"
          style={{ filter: "drop-shadow(0 0 12px rgba(255,45,149,.75))" }}
        />
        <circle
          cx={380 + R_TRACK * Math.cos(ma)}
          cy={380 + R_TRACK * Math.sin(ma)}
          r={11}
          fill="#F4F1FA"
          stroke={PINK}
          strokeWidth={4}
          style={{ filter: "drop-shadow(0 0 10px #FF2D95)" }}
        />
      </svg>
    </div>
  );
}

function Stat({
  label,
  value,
  note,
  color,
}: {
  label: string;
  value: React.ReactNode;
  note: string;
  color?: string;
}) {
  return (
    <div>
      <div
        className={MONO}
        style={{
          fontSize: 12,
          letterSpacing: ".16em",
          textTransform: "uppercase",
          color: "#8E87A8",
        }}
      >
        {label}
      </div>
      <div
        className="nb-stat-num"
        style={{
          marginTop: 10,
          fontWeight: 800,
          fontStretch: "125%",
          lineHeight: 1,
          fontVariantNumeric: "tabular-nums",
          color,
        }}
      >
        {value}
      </div>
      <div
        className={MONO}
        style={{ marginTop: 8, fontSize: 13, color: "#A9A3BE" }}
      >
        {note}
      </div>
    </div>
  );
}

const STARS =
  "radial-gradient(1.5px 1.5px at 8% 14%,rgba(255,255,255,.8),transparent),radial-gradient(1px 1px at 18% 62%,rgba(255,255,255,.6),transparent),radial-gradient(1px 1px at 27% 32%,rgba(255,255,255,.5),transparent),radial-gradient(1.5px 1.5px at 36% 88%,rgba(143,211,255,.8),transparent),radial-gradient(1px 1px at 64% 8%,rgba(255,255,255,.6),transparent),radial-gradient(1.5px 1.5px at 76% 74%,rgba(255,255,255,.7),transparent),radial-gradient(1px 1px at 86% 26%,rgba(255,182,220,.8),transparent),radial-gradient(1px 1px at 93% 90%,rgba(255,255,255,.5),transparent),radial-gradient(1px 1px at 52% 96%,rgba(255,255,255,.4),transparent),radial-gradient(1.5px 1.5px at 4% 46%,rgba(255,255,255,.5),transparent),radial-gradient(1px 1px at 96% 52%,rgba(143,211,255,.6),transparent)";

export default function QueuePage() {
  const { sim, fan, position } = useFan();
  const { state, config } = sim;

  const waiting = fan.stage === "queue" || fan.stage === "resale";
  const admitted = position === 0 && fan.stage !== "resale" && fan.stage !== "idle";
  const progress =
    fan.startPosition > 0 && position !== null
      ? Math.min(1, 1 - position / fan.startPosition)
      : 0;
  const eta =
    position === null || position === 0
      ? "acum"
      : `${Math.max(1, Math.ceil(position / Math.max(1, config.capacity)))}s`;

  return (
    <div className="nb-root">
      <div style={{ padding: "40px 0 100px" }}>
        <div className="nb-screen">
          <TopBar
            step={2}
            translucent
            chip={
              fan.stage === "resale" ? (
                <Chip tone="pink">
                  <Dot />
                  LISTĂ DE REVÂNZARE
                </Chip>
              ) : (
                <Chip tone="ice">
                  <Dot color={ICE} />
                  ÎN COADĂ · ~{eta}
                </Chip>
              )
            }
          />

          <div
            className="nb-stage"
            style={{
              background:
                "radial-gradient(60% 70% at 50% 46%,#24185A 0%,#140E30 40%,#0B0914 75%)",
            }}
          >
            <div
              style={{ position: "absolute", inset: 0, opacity: 0.8, backgroundImage: STARS }}
            />

            <div className="nb-dial">
              <Dial progress={progress} />
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  textAlign: "center",
                  padding: "0 14%",
                }}
              >
                <div
                  className={MONO}
                  style={{
                    fontSize: 12,
                    letterSpacing: ".2em",
                    textTransform: "uppercase",
                    color: "#A9A3BE",
                  }}
                >
                  {fan.stage === "resale"
                    ? "Lista de revânzare"
                    : "Sala de așteptare"}
                </div>
                <div
                  className={
                    admitted || position === null || fan.stage === "idle"
                      ? "nb-dial-word"
                      : "nb-dial-num"
                  }
                  style={{
                    marginTop: 14,
                    fontWeight: 800,
                    fontStretch: "105%",
                    lineHeight: 0.9,
                    letterSpacing: "-.03em",
                    fontVariantNumeric: "tabular-nums",
                    textShadow: "0 0 60px rgba(255,45,149,.35)",
                  }}
                >
                  {fan.stage === "idle"
                    ? "—"
                    : fan.stage === "resale"
                      ? formatNumber(state.resaleList)
                      : position === null
                        ? "TE AȘEZĂM"
                        : position === 0
                          ? "AI INTRAT"
                          : formatNumber(position)}
                </div>
                <div
                  className={MONO}
                  style={{
                    marginTop: 16,
                    fontSize: 13,
                    letterSpacing: ".18em",
                    textTransform: "uppercase",
                    color: "#D6D1E6",
                  }}
                >
                  {fan.stage === "idle"
                    ? "nu ești încă în coadă"
                    : fan.stage === "resale"
                      ? "oameni pe listă · stocul s-a terminat"
                      : position === 0
                        ? "poarta e deschisă pentru tine"
                        : "persoane în fața ta"}
                </div>

                {fan.stage === "idle" ? (
                  <Link
                    href="/"
                    className={MONO}
                    style={{
                      marginTop: 24,
                      padding: "12px 22px",
                      borderRadius: 999,
                      background: PINK,
                      color: "#fff",
                      fontSize: 12,
                      letterSpacing: ".12em",
                      textTransform: "uppercase",
                      textDecoration: "none",
                      fontWeight: 700,
                    }}
                  >
                    Alege un bilet
                  </Link>
                ) : (
                  <div
                    className={`${MONO} nb-dial-chip`}
                    style={{
                      marginTop: 24,
                      padding: "8px 14px",
                      borderRadius: 999,
                      background: "rgba(255,255,255,.06)",
                      boxShadow: "inset 0 0 0 1px rgba(255,255,255,.1)",
                      fontSize: 12,
                      color: "#A9A3BE",
                    }}
                  >
                    ai intrat ca #{formatNumber(fan.startPosition)} ·{" "}
                    {fan.category.label}
                  </div>
                )}

                {(admitted || fan.stage === "resale") && (
                  <Link
                    href={
                      fan.stage === "resale"
                        ? "/"
                        : fan.stage === "ticket"
                          ? "/bilet"
                          : "/checkout"
                    }
                    className={MONO}
                    style={{
                      marginTop: 16,
                      padding: "14px 26px",
                      borderRadius: 999,
                      background: fan.stage === "resale" ? "transparent" : PINK,
                      boxShadow:
                        fan.stage === "resale"
                          ? "inset 0 0 0 1px rgba(255,255,255,.22)"
                          : "0 20px 50px -18px rgba(255,45,149,.8)",
                      color: "#fff",
                      fontSize: 12,
                      letterSpacing: ".12em",
                      textTransform: "uppercase",
                      textDecoration: "none",
                      fontWeight: 700,
                    }}
                  >
                    {fan.stage === "resale"
                      ? "Înapoi la eveniment"
                      : fan.stage === "ticket"
                        ? "Vezi biletul →"
                        : "Continuă la checkout →"}
                  </Link>
                )}
              </div>
            </div>

            <div className="nb-side-l">
              <Stat
                label="Estimare intrare"
                value={eta}
                note={`la ${formatNumber(config.capacity)} admiși / secundă`}
              />
              <Stat
                label="Bilete rămase"
                value={formatNumber(state.stockRemaining)}
                note={`${formatNumber(state.reservedTickets)} rezervate acum`}
              />
            </div>

            <div className="nb-side-r">
              <Stat
                label="Boți opriți"
                value={formatNumber(state.botsBlocked)}
                note="nu ajung niciodată în coadă"
                color={ICE}
              />
              <Stat
                label="Biletul tău"
                value={
                  <>
                    {fan.category.price} <span style={{ fontSize: 22 }}>LEI</span>
                  </>
                }
                note={`${fan.category.label} · ${waiting ? "rezervat la admitere" : "early bird"}`}
              />
            </div>
          </div>

          <div className="nb-guarantees">
            <div>
              <div
                className="nb-h2"
                style={{
                  fontWeight: 800,
                  fontStretch: "125%",
                  lineHeight: 1.05,
                }}
              >
                DE CE COADA ASTA E CORECTĂ
              </div>
              <div
                style={{
                  marginTop: 14,
                  fontSize: 15,
                  lineHeight: 1.55,
                  color: "#A9A3BE",
                }}
              >
                Poți lăsa tab-ul deschis în fundal — locul tău nu se pierde.
              </div>
            </div>
            {[
              [
                "01",
                "Locul tău e fixat",
                "Poziția se stabilește când intri și e semnată pe server. Nimeni nu o poate modifica.",
              ],
              [
                "02",
                "Refresh-ul nu te mută",
                "Dai refresh, închizi tab-ul, schimbi rețeaua — revii pe aceeași poziție.",
              ],
              [
                "03",
                "Ordinea intrării, nu viteza",
                "Admitem în ritmul plăților, nu în ritmul în care apasă lumea pe refresh.",
              ],
            ].map(([index, title, text]) => (
              <div
                key={index}
                style={{
                  borderRadius: 24,
                  background: "#110D1E",
                  boxShadow: "inset 0 0 0 1px rgba(255,255,255,.07)",
                  padding: "clamp(20px, 2.6vw, 28px)",
                }}
              >
                <div
                  className={MONO}
                  style={{ fontSize: 12, letterSpacing: ".14em", color: "#FF6DB4" }}
                >
                  {index}
                </div>
                <div
                  style={{
                    marginTop: 12,
                    fontSize: 19,
                    fontWeight: 800,
                    fontStretch: "112%",
                  }}
                >
                  {title}
                </div>
                <div
                  style={{
                    marginTop: 8,
                    fontSize: 15,
                    lineHeight: 1.55,
                    color: "#A9A3BE",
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
  );
}
