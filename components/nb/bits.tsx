"use client";

import Link from "next/link";

export const PINK = "#FF2D95";
export const ICE = "#8FD3FF";
export const MONO = "nb-mono";

export function Dot({ color = PINK }: { color?: string }) {
  return (
    <span
      style={{
        width: 8,
        height: 8,
        borderRadius: "50%",
        background: color,
        flex: "none",
        display: "inline-block",
        animation: `${color === ICE ? "nbPulseIce" : "nbPulse"} 1.8s ease-out infinite`,
      }}
    />
  );
}

export function Shine() {
  return (
    <span
      style={{
        position: "absolute",
        top: 0,
        bottom: 0,
        left: 0,
        width: "30%",
        background:
          "linear-gradient(90deg, transparent, rgba(255,255,255,.45), transparent)",
        animation: "nbShine 3.4s ease-in-out infinite",
        pointerEvents: "none",
      }}
    />
  );
}

export function Logo({ size = 26 }: { size?: number }) {
  const inset = size > 22 ? 3 : 2;
  return (
    <div style={{ position: "relative", width: size, height: size, flex: "none" }}>
      <div
        style={{
          position: "absolute",
          inset,
          borderRadius: "50%",
          background:
            "radial-gradient(circle at 35% 30%,#FF8CC6,#FF2D95 45%,#6E0C43 100%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: -5,
          right: -5,
          top: size > 22 ? 9 : 7,
          height: size > 22 ? 8 : 6,
          borderRadius: "50%",
          border: "1.5px solid #F4F1FA",
          transform: "rotate(-18deg)",
        }}
      />
    </div>
  );
}

const STEPS = [
  { href: "/", label: "Eveniment" },
  { href: "/coada", label: "Coadă" },
  { href: "/checkout", label: "Checkout" },
  { href: "/bilet", label: "Bilet" },
];

/** Bara de sus, identică pe toate ecranele fanului. */
export function TopBar({
  step,
  chip,
  translucent = false,
}: {
  step: 1 | 2 | 3 | 4;
  chip: React.ReactNode;
  translucent?: boolean;
}) {
  return (
    <div
      className="nb-topbar"
      style={{
        position: "relative",
        zIndex: 3,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        borderBottom: "1px solid rgba(255,255,255,.07)",
        background: translucent ? "rgba(11,9,20,.6)" : undefined,
      }}
    >
      <Link
        href="/"
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          color: "#F4F1FA",
          textDecoration: "none",
        }}
      >
        <Logo />
        <div className="nb-logo-text">
          PROMENADA NIBIRU <span style={{ color: PINK }}>2027</span>
        </div>
      </Link>

      <div
        className={MONO}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          fontSize: 12,
          letterSpacing: ".08em",
          textTransform: "uppercase",
        }}
      >
        {STEPS.map((item, index) => {
          const number = index + 1;
          const done = number < step;
          const active = number === step;
          return (
            <div key={item.href} style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Link
                href={item.href}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "6px 14px 6px 6px",
                  borderRadius: 999,
                  textDecoration: "none",
                  background: active ? "rgba(255,45,149,.14)" : undefined,
                  border: active
                    ? "1px solid rgba(255,45,149,.45)"
                    : "1px solid transparent",
                  color: active ? "#FF6DB4" : done ? "#C9C3DB" : "#8E87A8",
                }}
              >
                <span
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: "50%",
                    boxSizing: "border-box",
                    display: "grid",
                    placeItems: "center",
                    fontSize: done ? 11 : 10,
                    fontWeight: done || active ? 700 : 400,
                    background: active
                      ? PINK
                      : done
                        ? "rgba(143,211,255,.14)"
                        : undefined,
                    color: active ? "#fff" : done ? ICE : undefined,
                    border: !active && !done ? "1px solid rgba(255,255,255,.18)" : undefined,
                  }}
                >
                  {done ? "✓" : `0${number}`}
                </span>
                <span className="nb-step-label">{item.label}</span>
              </Link>
              {index < STEPS.length - 1 && (
                <span
                  style={{
                    width: 18,
                    height: 1,
                    background: done ? "rgba(143,211,255,.5)" : "rgba(255,255,255,.16)",
                  }}
                />
              )}
            </div>
          );
        })}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <Link
          href="/evenimente"
          className={`${MONO} nb-ghost nb-chip-demo`}
          style={{
            padding: "8px 12px",
            borderRadius: 999,
            background: "rgba(255,45,149,.1)",
            border: "1px solid rgba(255,45,149,.4)",
            fontSize: 10,
            letterSpacing: ".12em",
            textTransform: "uppercase",
            color: "#FF7AC0",
            textDecoration: "none",
          }}
        >
          toate evenimentele
        </Link>
        <Link
          href="/consola"
          className={`${MONO} nb-ghost`}
          style={{
            padding: "8px 12px",
            borderRadius: 999,
            border: "1px solid rgba(255,255,255,.14)",
            fontSize: 10,
            letterSpacing: ".12em",
            textTransform: "uppercase",
            color: "#C9C3DB",
            textDecoration: "none",
          }}
        >
          vezi în spate
        </Link>
        {chip}
      </div>
    </div>
  );
}

export function Chip({
  children,
  tone,
}: {
  children: React.ReactNode;
  tone: "neutral" | "ice" | "pink";
}) {
  const styles =
    tone === "ice"
      ? {
          background: "rgba(143,211,255,.08)",
          border: "1px solid rgba(143,211,255,.3)",
          color: ICE,
        }
      : tone === "pink"
        ? {
            background: "rgba(255,45,149,.1)",
            border: "1px solid rgba(255,45,149,.4)",
            color: "#FF7AC0",
          }
        : {
            background: "rgba(255,255,255,.05)",
            border: "1px solid rgba(255,255,255,.1)",
            color: "#C9C3DB",
          };
  return (
    <div
      className={MONO}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding: "10px 16px",
        borderRadius: 999,
        fontSize: 12,
        letterSpacing: ".1em",
        fontVariantNumeric: "tabular-nums",
        ...styles,
      }}
    >
      {children}
    </div>
  );
}

export function Cta({
  label,
  onClick,
  href,
}: {
  label: string;
  onClick?: () => void;
  href?: string;
}) {
  const style: React.CSSProperties = {
    marginTop: 28,
    position: "relative",
    overflow: "hidden",
    height: 76,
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
    textDecoration: "none",
    boxShadow:
      "0 24px 60px -16px rgba(255,45,149,.75), inset 0 1px 0 rgba(255,255,255,.35)",
    cursor: "pointer",
    border: "none",
    width: "100%",
    fontFamily: "inherit",
  };
  const inner = (
    <>
      <Shine />
      <span style={{ position: "relative" }}>{label}</span>
      <span style={{ position: "relative", fontSize: 22 }}>→</span>
    </>
  );
  if (href) {
    return (
      <Link href={href} style={style}>
        {inner}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick} style={style}>
      {inner}
    </button>
  );
}
