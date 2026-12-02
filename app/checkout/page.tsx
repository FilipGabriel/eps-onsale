"use client";

import Link from "next/link";
import { useState } from "react";
import { Chip, Dot, ICE, MONO, PINK, Shine, TopBar } from "@/components/nb/bits";
import { useFan } from "@/components/SimProvider";
import { formatClock, formatNumber, formatWait } from "@/lib/format";

const QUANTITIES = [1, 2, 3, 4, 5, 6];
const SEGMENTS = 48;

export default function CheckoutPage() {
  const { sim, fan, holdLeft, setQuantity, setInstallments, pay, restart } =
    useFan();
  const [busy, setBusy] = useState(false);

  const paid = fan.stage === "ticket";
  const active = fan.stage === "checkout" || paid;
  const total = fan.category.price * fan.quantity;
  const dueNow = fan.installments ? 10 : total;
  const perMonth = Math.round((total - 10) / 3);
  const left = holdLeft ?? 0;
  const activeSegments = Math.ceil(
    (left / Math.max(1, sim.config.holdSeconds)) * SEGMENTS,
  );

  const send = async () => {
    setBusy(true);
    try {
      await pay();
    } finally {
      setBusy(false);
    }
  };

  if (!active) {
    return (
      <div className="nb-root">
        <div style={{ padding: "40px 0 100px" }}>
          <div className="nb-screen">
            <TopBar
              step={3}
              chip={
                <Chip tone="neutral">
                  {fan.stage === "expired" ? "REZERVARE EXPIRATĂ" : "FĂRĂ REZERVARE"}
                </Chip>
              }
            />
            <div style={{ padding: "clamp(28px,6vw,96px) clamp(16px,6vw,96px) clamp(40px,8vw,120px)", minHeight: 320 }}>
              <div
                className="nb-h1-checkout"
                style={{
                  fontWeight: 800,
                  fontStretch: "125%",
                  lineHeight: 0.95,
                  letterSpacing: "-.02em",
                }}
              >
                {fan.stage === "expired"
                  ? "REZERVAREA A EXPIRAT"
                  : fan.stage === "resale"
                    ? "EȘTI PE LISTA DE REVÂNZARE"
                    : "NU AI O REZERVARE"}
              </div>
              <p
                style={{
                  margin: "24px 0 0",
                  maxWidth: 620,
                  fontSize: 19,
                  lineHeight: 1.5,
                  color: "#C9C3DB",
                }}
              >
                {fan.stage === "expired"
                  ? `Holdul de ${Math.round(sim.config.holdSeconds / 60)} minute a trecut fără plată, iar biletele s-au întors în vânzare pentru cei din coadă.`
                  : fan.stage === "resale"
                    ? "Stocul s-a terminat cât erai în coadă. Nu primești eroare: ești pe lista de revânzare și intri în ordine când expiră holduri neplătite."
                    : "Checkout-ul se deschide după ce sala de așteptare te admite."}
              </p>
              <div style={{ marginTop: 36, display: "flex", gap: 12 }}>
                <Link
                  href="/coada"
                  className={MONO}
                  style={{
                    height: 56,
                    padding: "0 26px",
                    borderRadius: 999,
                    display: "flex",
                    alignItems: "center",
                    boxShadow: "inset 0 0 0 1px rgba(255,255,255,.22)",
                    color: "#F4F1FA",
                    textDecoration: "none",
                    fontSize: 12,
                    letterSpacing: ".12em",
                    textTransform: "uppercase",
                  }}
                >
                  Vezi coada
                </Link>
                <button
                  type="button"
                  onClick={restart}
                  className={MONO}
                  style={{
                    height: 56,
                    padding: "0 26px",
                    borderRadius: 999,
                    border: "none",
                    background: PINK,
                    color: "#fff",
                    fontSize: 12,
                    letterSpacing: ".12em",
                    textTransform: "uppercase",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Ia-o de la capăt
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="nb-root">
      <div style={{ padding: "40px 0 100px" }}>
        <div className="nb-screen">
          <div
            style={{
              position: "absolute",
              right: -200,
              top: -260,
              width: 900,
              height: 900,
              borderRadius: "50%",
              background:
                "radial-gradient(circle,rgba(255,45,149,.16),transparent 62%)",
              pointerEvents: "none",
            }}
          />
          <TopBar
            step={3}
            chip={
              paid ? (
                <Chip tone="ice">
                  <span style={{ fontWeight: 700 }}>✓</span>COMANDĂ CONFIRMATĂ
                </Chip>
              ) : (
                <Chip tone="pink">
                  <Dot />
                  REZERVAT · {formatClock(left)}
                </Chip>
              )
            }
          />

          <div className="nb-checkout-grid" style={{ position: "relative", zIndex: 2 }}>
            <div
              className="nb-card"
              style={{
                borderRadius: 32,
                background: "#110D1E",
                boxShadow: "inset 0 0 0 1px rgba(255,255,255,.07)",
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
                Checkout · bilete ținute pe numele tău
              </div>
              <div
                className="nb-h1-checkout"
                style={{
                  marginTop: 14,
                  fontWeight: 800,
                  fontStretch: "125%",
                  lineHeight: 0.95,
                  letterSpacing: "-.02em",
                  textTransform: "uppercase",
                }}
              >
                {fan.category.label}
              </div>
              <div style={{ marginTop: 12, fontSize: 17, color: "#C9C3DB" }}>
                {fan.category.note}
              </div>

              <div
                style={{
                  marginTop: 36,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <span
                  className={MONO}
                  style={{
                    fontSize: 12,
                    letterSpacing: ".16em",
                    textTransform: "uppercase",
                    color: "#8E87A8",
                  }}
                >
                  Câte bilete
                </span>
                <span className={MONO} style={{ fontSize: 13, color: "#A9A3BE" }}>
                  {fan.category.price} lei / bilet · max. 6
                </span>
              </div>
              <div style={{ marginTop: 16, display: "flex", gap: 12 }}>
                {QUANTITIES.map((quantity) => {
                  const on = fan.quantity === quantity;
                  return (
                    <button
                      key={quantity}
                      type="button"
                      className={on ? "nb-qty" : "nb-qty nb-qty-off"}
                      onClick={() => !paid && setQuantity(quantity)}
                      disabled={paid}
                      style={{
                        borderRadius: "50%",
                        border: "none",
                        display: "grid",
                        placeItems: "center",
                        fontFamily: "inherit",
                        fontSize: 20,
                        fontWeight: on ? 800 : 700,
                        cursor: paid ? "default" : "pointer",
                        background: on ? "#F4F1FA" : "transparent",
                        color: on ? "#0B0914" : "#C9C3DB",
                        boxShadow: on
                          ? "0 0 0 6px rgba(244,241,250,.08),0 14px 34px -8px rgba(244,241,250,.45)"
                          : "inset 0 0 0 1px rgba(255,255,255,.14)",
                        opacity: paid && !on ? 0.4 : 1,
                      }}
                    >
                      {quantity}
                    </button>
                  );
                })}
              </div>

              <div
                onClick={() => !paid && setInstallments(!fan.installments)}
                style={{
                  marginTop: 28,
                  display: "flex",
                  alignItems: "center",
                  gap: 20,
                  padding: "22px 24px",
                  borderRadius: 20,
                  cursor: paid ? "default" : "pointer",
                  background: fan.installments
                    ? "rgba(255,45,149,.1)"
                    : "rgba(255,255,255,.025)",
                  boxShadow: fan.installments
                    ? "inset 0 0 0 1.5px rgba(255,45,149,.6)"
                    : "inset 0 0 0 1px rgba(255,255,255,.1)",
                }}
              >
                <div
                  style={{
                    width: 50,
                    height: 30,
                    borderRadius: 999,
                    background: fan.installments ? PINK : "rgba(255,255,255,.14)",
                    position: "relative",
                    flex: "none",
                    boxShadow: fan.installments
                      ? "0 0 18px rgba(255,45,149,.6)"
                      : undefined,
                  }}
                >
                  <div
                    style={{
                      position: "absolute",
                      left: fan.installments ? undefined : 4,
                      right: fan.installments ? 4 : undefined,
                      top: 4,
                      width: 22,
                      height: 22,
                      borderRadius: "50%",
                      background: fan.installments ? "#fff" : "#C9C3DB",
                    }}
                  />
                </div>
                <div>
                  <div style={{ fontSize: 18, fontWeight: 700 }}>
                    Plată în rate: 10 lei acum
                  </div>
                  <div
                    className={MONO}
                    style={{
                      marginTop: 6,
                      fontSize: 13,
                      lineHeight: 1.5,
                      color: fan.installments ? "#D6D1E6" : "#A9A3BE",
                    }}
                  >
                    restul în 3 rate lunare de {formatNumber(perMonth)} lei ·
                    biletul se emite acum, nu la ultima rată
                  </div>
                </div>
              </div>

              <div
                style={{
                  marginTop: 32,
                  paddingTop: 26,
                  borderTop: "1px solid rgba(255,255,255,.1)",
                  display: "flex",
                  alignItems: "flex-end",
                  justifyContent: "space-between",
                  gap: 20,
                }}
              >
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
                    Total
                  </div>
                  <div
                    className={MONO}
                    style={{ marginTop: 6, fontSize: 13, color: "#A9A3BE" }}
                  >
                    {fan.quantity} × {fan.category.label}
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div
                    className="nb-total"
                    style={{
                      fontWeight: 800,
                      fontStretch: "125%",
                      lineHeight: 0.9,
                      letterSpacing: "-.02em",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {formatNumber(total)} <span style={{ fontSize: 24 }}>LEI</span>
                  </div>
                  {fan.installments && (
                    <div
                      className={MONO}
                      style={{ marginTop: 8, fontSize: 13, color: "#FF7AC0" }}
                    >
                      10 lei azi · 3 × {formatNumber(perMonth)} lei
                    </div>
                  )}
                </div>
              </div>

              {!paid ? (
                <>
                  <button
                    type="button"
                    onClick={send}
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
                      PLĂTEȘTE {formatNumber(dueNow)} LEI
                      {fan.installments ? " ACUM" : ""}
                    </span>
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
                    Apasă liniștit de două ori — nu plătești de două ori
                  </div>
                </>
              ) : (
                <div
                  style={{
                    marginTop: 28,
                    padding: 28,
                    borderRadius: 24,
                    background: "rgba(143,211,255,.08)",
                    boxShadow: "inset 0 0 0 1px rgba(143,211,255,.35)",
                  }}
                >
                  <div
                    className={MONO}
                    style={{
                      fontSize: 12,
                      letterSpacing: ".14em",
                      textTransform: "uppercase",
                      color: "#8FD3FF",
                    }}
                  >
                    Plată confirmată · comanda {fan.orderId}
                  </div>
                  <div
                    style={{
                      marginTop: 10,
                      fontSize: 34,
                      fontWeight: 800,
                      fontStretch: "118%",
                    }}
                  >
                    BILETELE SUNT ALE TALE
                  </div>
                  <div style={{ marginTop: 20, display: "flex", gap: 12 }}>
                    <Link
                      href="/bilet"
                      className={MONO}
                      style={{
                        height: 56,
                        padding: "0 26px",
                        borderRadius: 999,
                        display: "flex",
                        alignItems: "center",
                        background: PINK,
                        color: "#fff",
                        textDecoration: "none",
                        fontSize: 12,
                        letterSpacing: ".12em",
                        textTransform: "uppercase",
                        fontWeight: 700,
                      }}
                    >
                      Vezi biletul →
                    </Link>
                    <button
                      type="button"
                      onClick={send}
                      disabled={busy}
                      className={`${MONO} nb-ghost`}
                      style={{
                        height: 56,
                        padding: "0 26px",
                        borderRadius: 999,
                        border: "none",
                        boxShadow: "inset 0 0 0 1px rgba(255,255,255,.22)",
                        background: "transparent",
                        color: "#F4F1FA",
                        fontSize: 12,
                        letterSpacing: ".12em",
                        textTransform: "uppercase",
                        cursor: "pointer",
                      }}
                    >
                      Trimite plata încă o dată
                    </button>
                  </div>
                  {fan.duplicateBlocked > 0 && (
                    <div
                      className={MONO}
                      style={{
                        marginTop: 18,
                        fontSize: 13,
                        lineHeight: 1.55,
                        color: "#8FD3FF",
                      }}
                    >
                      {fan.duplicateBlocked} trimiteri duble oprite de server:
                      aceeași comandă s-a întors înapoi, stocul nu a scăzut a
                      doua oară.
                    </div>
                  )}
                </div>
              )}

              {fan.payLog.length > 0 && (
                <div
                  className={MONO}
                  style={{
                    marginTop: 20,
                    padding: 16,
                    borderRadius: 16,
                    background: "rgba(0,0,0,.35)",
                    boxShadow: "inset 0 0 0 1px rgba(255,255,255,.07)",
                    fontSize: 11,
                    lineHeight: 1.6,
                    color: "#A9A3BE",
                  }}
                >
                  {fan.payLog.map((line, index) => (
                    <div key={index}>{line}</div>
                  ))}
                </div>
              )}
            </div>

            <div
              style={{
                borderRadius: 32,
                background: paid
                  ? "radial-gradient(90% 70% at 85% 0%,rgba(143,211,255,.22),transparent 65%),#0F1626"
                  : "radial-gradient(90% 70% at 85% 0%,rgba(255,45,149,.3),transparent 65%),#160F26",
                boxShadow: paid
                  ? "inset 0 0 0 1px rgba(143,211,255,.35),0 40px 100px -40px rgba(143,211,255,.35)"
                  : "inset 0 0 0 1px rgba(255,45,149,.35),0 40px 100px -40px rgba(255,45,149,.45)",
                padding: "clamp(20px, 3vw, 40px)",
              }}
            >
              <div
                className={MONO}
                style={{
                  fontSize: 12,
                  letterSpacing: ".16em",
                  textTransform: "uppercase",
                  color: paid ? ICE : "#FF7AC0",
                }}
              >
                {paid
                  ? "Plătit · rezervarea nu mai expiră"
                  : "Biletele sunt rezervate încă"}
              </div>
              <div
                className={paid ? "nb-dial-word" : "nb-timer"}
                style={{
                  marginTop: 14,
                  fontWeight: 800,
                  fontStretch: "112%",
                  lineHeight: 0.9,
                  letterSpacing: "-.03em",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {paid ? "PLĂTIT" : formatClock(left)}
              </div>
              <div style={{ marginTop: 28, display: "flex", gap: 3, height: 44 }}>
                {Array.from({ length: SEGMENTS }, (_, i) => {
                  const on = paid || i < activeSegments;
                  const current = !paid && i === activeSegments - 1;
                  return (
                    <div
                      key={i}
                      style={{
                        flex: 1,
                        borderRadius: 3,
                        background: paid
                          ? ICE
                          : on
                            ? current
                              ? "#FF8CC6"
                              : PINK
                            : "rgba(255,255,255,.08)",
                        boxShadow: on
                          ? paid
                            ? "0 0 14px rgba(143,211,255,.45)"
                            : "0 0 14px rgba(255,45,149,.45)"
                          : "none",
                        animation: current
                          ? "nbBlink 1s ease-in-out infinite"
                          : undefined,
                      }}
                    />
                  );
                })}
              </div>
              <div
                className={MONO}
                style={{
                  marginTop: 10,
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: 11,
                  letterSpacing: ".12em",
                  color: "#8E87A8",
                }}
              >
                <span>{paid ? "emis" : "0:00"}</span>
                <span>
                  {paid ? "fără expirare" : formatClock(sim.config.holdSeconds)}
                </span>
              </div>
              <div
                style={{
                  marginTop: 24,
                  fontSize: 15,
                  lineHeight: 1.55,
                  color: "#D6D1E6",
                }}
              >
                {paid
                  ? "Plata a trecut, așa că rezervarea s-a transformat în bilet. Nu mai există cronometru: biletul e al tău, cu validare offline la poartă."
                  : "Biletele sunt ținute pe numele tău. Când timerul ajunge la zero, se întorc în vânzare pentru cei din coadă."}
              </div>
              <div
                className={MONO}
                style={{
                  marginTop: 28,
                  paddingTop: 22,
                  borderTop: "1px solid rgba(255,255,255,.1)",
                  display: "grid",
                  gap: 12,
                  fontSize: 13,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    color: "#A9A3BE",
                  }}
                >
                  <span>AI INTRAT ÎN COADĂ CA</span>
                  <span style={{ color: "#F4F1FA" }}>
                    #{formatNumber(fan.startPosition)}
                  </span>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    color: "#A9A3BE",
                  }}
                >
                  <span>TIMP DE AȘTEPTARE</span>
                  <span style={{ color: "#F4F1FA" }}>
                    {formatWait(
                      fan.startPosition / Math.max(1, sim.config.capacity),
                    )}
                  </span>
                </div>
                {paid && fan.orderId && (
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      color: "#A9A3BE",
                    }}
                  >
                    <span>COMANDA</span>
                    <span style={{ color: ICE }}>{fan.orderId}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
