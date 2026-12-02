"use client";

import Link from "next/link";
import Script from "next/script";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  CATEGORIES,
  CREW,
  FRIENDS,
  ICE,
  MON,
  MS,
  PINK,
  STAY_OPTIONS,
  SUGGESTIONS,
  TICKET_OPTIONS,
  TRANSPORT_OPTIONS,
  WD,
  askAi,
  buildEvents,
  buildMapData,
  GEO,
  countdown,
  firstDayWithEvent,
  fmt,
  inMonth,
  onDay,
  p2,
  pluralEvents,
  queueAt,
  type DerivedEvent,
} from "@/lib/events/data";

const MONO = "nb-mono";
const MONTHS = [5, 6, 7, 8];

/** Custom element: harta își aduce singură d3 și geometria, de pe CDN. */
const RoLiveMap = "ro-live-map" as unknown as React.ElementType;

/** Ticăie singură, izolat: doar cifra dinăuntru se re-randează. */
function Ticking({
  render,
  every = 1000,
}: {
  render: (t: number) => React.ReactNode;
  every?: number;
}) {
  const [t, setT] = useState(0);
  useEffect(() => {
    const started = performance.now();
    const id = setInterval(() => setT((performance.now() - started) / 1000), every);
    return () => clearInterval(id);
  }, [every]);
  return <>{render(t)}</>;
}

function Dot({ color = PINK }: { color?: string }) {
  return (
    <span
      style={{
        width: 8,
        height: 8,
        borderRadius: "50%",
        background: color,
        color,
        flex: "none",
        display: "inline-block",
        animation: "evPulse 1.8s ease-out infinite",
      }}
    />
  );
}

function Shine() {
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
        animation: "evShine 3.4s ease-in-out infinite",
        pointerEvents: "none",
      }}
    />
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

function HeroRing({ clip }: { clip: string }) {
  return (
    <div
      style={{
        position: "absolute",
        right: -320,
        top: -110,
        width: 920,
        height: 920,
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
            "0 0 50px rgba(255,45,149,.5), inset 0 0 50px rgba(255,45,149,.3)",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 50,
          borderRadius: "50%",
          border: "3px dashed rgba(143,211,255,.45)",
          animation: "evSpin 70s linear infinite",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 110,
          borderRadius: "50%",
          border: "2px solid rgba(255,255,255,.14)",
        }}
      />
      <div
        style={{ position: "absolute", inset: 0, animation: "evSpin 18s linear infinite" }}
      >
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: 0,
            width: 0,
            height: 0,
            animation: "evSpinRev 18s linear infinite",
          }}
        >
          <div
            style={{
              position: "absolute",
              left: -11,
              top: -11,
              width: 22,
              height: 22,
              borderRadius: "50%",
              background: "#F4F1FA",
              boxShadow: "0 0 22px 6px rgba(143,211,255,.8)",
              transform: "scaleY(5)",
            }}
          />
        </div>
      </div>
    </div>
  );
}

function Avatars({
  list,
  size = 24,
}: {
  list: { i: string; c: string; ml: string }[];
  size?: number;
}) {
  return (
    <div style={{ display: "flex", flex: "none" }}>
      {list.map((a) => (
        <span
          key={a.i}
          style={{
            width: size,
            height: size,
            borderRadius: "50%",
            display: "grid",
            placeItems: "center",
            fontSize: size > 30 ? 11 : 9,
            fontWeight: 800,
            color: "#0B0914",
            boxShadow: `0 0 0 ${size > 30 ? 3 : 2}px #110D1E`,
            marginLeft: a.ml,
            background: a.c,
          }}
        >
          {a.i}
        </span>
      ))}
    </div>
  );
}

function PosterCard({ e }: { e: DerivedEvent }) {
  return (
    <>
      <div style={{ position: "absolute", inset: 0, background: e.pattern }} />
      <div
        style={{
          position: "absolute",
          right: -70,
          top: -70,
          width: 220,
          height: 220,
          borderRadius: "50%",
          background: e.orb,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(180deg,rgba(11,9,20,0) 35%,rgba(11,9,20,.75) 100%)",
        }}
      />
      <div
        className="ev-poster-text"
        style={{
          position: "absolute",
          left: 16,
          right: 16,
          bottom: 14,
          fontWeight: 800,
          fontStretch: "125%",
          lineHeight: 0.88,
          letterSpacing: "-.02em",
          textTransform: "uppercase",
          fontSize: e.pSize,
          color: e.pColor,
        }}
      >
        {e.poster}
      </div>
    </>
  );
}

export default function EvenimentePage() {
  const [t, setT] = useState(0);
  const [month, setMonth] = useState(6);
  const [day, setDay] = useState(10);
  const [cat, setCat] = useState("Toate");
  const [avail, setAvail] = useState(false);
  const [q, setQ] = useState("");
  const [sq, setSq] = useState("");
  const [thinking, setThinking] = useState(false);
  const [mapOn, setMapOn] = useState(false);
  const [pB, setPB] = useState(0);
  const [pT, setPT] = useState(0);
  const [pC, setPC] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const all = useMemo(() => buildEvents(0), []);
  const filtered = all.filter(
    (e) => (cat === "Toate" || e.cat === cat) && (!avail || e.status !== "soldout"),
  );
  const base = all.filter((e) => !avail || e.status !== "soldout");

  const submit = (value: string) => {
    const s = value.trim();
    if (!s) return;
    if (timer.current) clearTimeout(timer.current);
    setQ(s);
    setSq(s);
    setThinking(true);
    timer.current = setTimeout(() => setThinking(false), 1100);
  };

  // „Pentru tine"
  const feed = all
    .filter((e) => !["nibiru", "kosma2"].includes(e.id) && e.status !== "soldout")
    .sort((a, b) => b.m - a.m);
  const tp = feed[0];
  const tpLongest = Math.max(...tp.poster.split(" ").map((w) => w.length));
  const feedRest = feed.slice(1, 4);
  const ai = sq ? askAi(sq, all, feed) : null;

  // Drop-uri
  const drops = all
    .filter((e) => e.status === "drop")
    .sort((a, b) => (a.dropIn ?? 0) - (b.dropIn ?? 0));
  const dropMain = drops[0];
  const dropUnits: ["ZILE", "ORE", "MIN", "SEC"] = ["ZILE", "ORE", "MIN", "SEC"];
  const dropValue = (t: number, unit: string) => {
    const r = Math.max(0, (dropMain?.dropIn ?? 0) - t);
    if (unit === "ZILE") return Math.floor(r / 86400);
    if (unit === "ORE") return Math.floor((r % 86400) / 3600);
    if (unit === "MIN") return Math.floor((r % 3600) / 60);
    return Math.floor(r % 60);
  };

  // Calendar
  const first = new Date(2027, month, 1);
  const offset = (first.getDay() + 6) % 7;
  const dim = new Date(2027, month + 1, 0).getDate();
  const totalCells = Math.ceil((offset + dim) / 7) * 7;
  const selDate = new Date(2027, month, day);
  const dayEvents = onDay(filtered, selDate).map((e) => {
    const k = Math.round((selDate.getTime() - e.s.getTime()) / 86400000) + 1;
    const n = Math.round((e.en.getTime() - e.s.getTime()) / 86400000) + 1;
    return { ...e, when: e.multi ? `ZIUA ${k}/${n}` : e.time };
  });

  // Harta + cererea
  const mapData = useMemo(() => buildMapData(all), [all]);
  const mapNode = useMemo(
    () => <RoLiveMap data={mapData} style={{ position: "absolute", inset: 0 }} />,
    [mapData],
  );
  const byWatch = all.slice().sort((a, b) => b.wl - a.wl);
  const maxWatch = Math.sqrt(byWatch[0].wl);
  const totalWatch = fmt(all.reduce((acc, e) => acc + e.wl, 0));

  // Gașca
  const share =
    TICKET_OPTIONS[pB].p + TRANSPORT_OPTIONS[pT].p + STAY_OPTIONS[pC].p;

  const optionRow = (
    options: { l: string; s: string; p: number }[],
    selected: number,
    onPick: (index: number) => void,
  ) => (
    <div
      className="ev-2"
      style={{ marginTop: 10, display: "grid", gap: 8 }}
    >
      {options.map((o, k) => {
        const on = k === selected;
        return (
          <div
            key={o.l}
            onClick={() => onPick(k)}
            style={{
              display: "grid",
              gridTemplateColumns: "18px minmax(0,1fr) auto",
              gap: 12,
              alignItems: "center",
              padding: "14px 16px",
              borderRadius: 16,
              cursor: "pointer",
              transition: "background .2s, box-shadow .2s",
              background: on ? "rgba(255,45,149,.1)" : "rgba(255,255,255,.025)",
              boxShadow: on
                ? "inset 0 0 0 1.5px #FF2D95"
                : "inset 0 0 0 1px rgba(255,255,255,.1)",
            }}
          >
            <span
              style={{
                width: 18,
                height: 18,
                borderRadius: "50%",
                transition: "box-shadow .2s",
                boxShadow: on
                  ? "inset 0 0 0 6px #FF2D95"
                  : "inset 0 0 0 1.5px rgba(255,255,255,.3)",
              }}
            />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 15, fontWeight: 700 }}>{o.l}</div>
              <div
                className={MONO}
                style={{ marginTop: 3, fontSize: 10.5, color: "#A9A3BE" }}
              >
                {o.s}
              </div>
            </div>
            <span
              style={{ fontSize: 15, fontWeight: 800, fontStretch: "110%" }}
            >
              {o.p} LEI
            </span>
          </div>
        );
      })}
    </div>
  );

  const sectionTitle = (eyebrow: string, title: string) => (
    <div>
      <div
        className={MONO}
        style={{
          fontSize: 12,
          letterSpacing: ".18em",
          textTransform: "uppercase",
          color: "#8E87A8",
        }}
      >
        {eyebrow}
      </div>
      <div
        className="ev-h2"
        style={{
          marginTop: 10,
          fontWeight: 800,
          fontStretch: "125%",
          lineHeight: 0.95,
          letterSpacing: "-.02em",
        }}
      >
        {title}
      </div>
    </div>
  );

  return (
    <div className="nb-root ev-root">
      <div className="ev-page">
        {/* HEADER */}
        <header className="ev-header ev-pad">
          <div style={{ display: "flex", alignItems: "center", gap: 12, flex: "none" }}>
            <div style={{ position: "relative", width: 26, height: 26, flex: "none" }}>
              <div
                style={{
                  position: "absolute",
                  inset: 3,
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
                  top: 9,
                  height: 8,
                  borderRadius: "50%",
                  border: "1.5px solid #F4F1FA",
                  transform: "rotate(-18deg)",
                }}
              />
            </div>
            <div style={{ fontSize: 20, fontWeight: 800, fontStretch: "125%", letterSpacing: ".02em" }}>
              EPS
            </div>
            <div
              className={`${MONO} ev-hide-sm`}
              style={{
                fontSize: 10,
                letterSpacing: ".18em",
                color: "#8E87A8",
                paddingLeft: 12,
                borderLeft: "1px solid rgba(255,255,255,.14)",
              }}
            >
              LIVE TICKETING
            </div>
          </div>

          <nav
            className={MONO}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 4,
              fontSize: 12,
              letterSpacing: ".08em",
              textTransform: "uppercase",
            }}
          >
            <a
              href="#evenimente"
              style={{
                padding: "10px 16px",
                borderRadius: 999,
                background: "rgba(255,45,149,.14)",
                boxShadow: "inset 0 0 0 1px rgba(255,45,149,.45)",
                color: "#FF6DB4",
              }}
            >
              Evenimente
            </a>
            <a href="#calendar" className="ev-navlink" style={{ padding: "10px 16px", borderRadius: 999, color: "#A9A3BE" }}>
              Calendar
            </a>
            <Link
              href="/bilet"
              className="ev-navlink"
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "10px 16px",
                borderRadius: 999,
                color: "#A9A3BE",
              }}
            >
              Biletele mele
              <span
                style={{
                  minWidth: 18,
                  height: 18,
                  padding: "0 5px",
                  boxSizing: "border-box",
                  borderRadius: 999,
                  background: PINK,
                  color: "#fff",
                  display: "grid",
                  placeItems: "center",
                  fontSize: 10,
                  fontWeight: 700,
                }}
              >
                2
              </span>
            </Link>
            <a href="#organizatori" className="ev-navlink" style={{ padding: "10px 16px", borderRadius: 999, color: "#A9A3BE" }}>
              Pentru organizatori
            </a>
          </nav>

          <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 12 }}>
            <div
              className="ev-hide-md"
              style={{
                width: 320,
                height: 44,
                boxSizing: "border-box",
                padding: "0 8px 0 18px",
                borderRadius: 999,
                background: "rgba(255,255,255,.04)",
                boxShadow: "inset 0 0 0 1px rgba(255,255,255,.1)",
                display: "flex",
                alignItems: "center",
                gap: 12,
                color: "#8E87A8",
                fontSize: 14,
              }}
            >
              <span
                style={{
                  width: 13,
                  height: 13,
                  borderRadius: "50%",
                  boxShadow: "inset 0 0 0 2px #8E87A8",
                  position: "relative",
                  flex: "none",
                }}
              >
                <span
                  style={{
                    position: "absolute",
                    right: -4,
                    bottom: -3,
                    width: 6,
                    height: 2,
                    background: "#8E87A8",
                    transform: "rotate(45deg)",
                  }}
                />
              </span>
              <span style={{ flex: 1 }}>Caută sau descrie ce vrei să faci</span>
              <span
                className={MONO}
                style={{
                  fontSize: 11,
                  padding: "5px 8px",
                  borderRadius: 999,
                  background: "rgba(255,255,255,.07)",
                  color: "#A9A3BE",
                }}
              >
                ⌘K
              </span>
            </div>
            <Link
              href="/"
              className={`${MONO} nb-ghost`}
              style={{
                padding: "10px 14px",
                borderRadius: 999,
                border: "1px solid rgba(255,255,255,.14)",
                fontSize: 10,
                letterSpacing: ".12em",
                textTransform: "uppercase",
                color: "#C9C3DB",
              }}
            >
              on-sale live
            </Link>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: "50%",
                background: "linear-gradient(140deg,#2C1C68,#1E1446)",
                boxShadow: "inset 0 0 0 1px rgba(255,255,255,.18)",
                display: "grid",
                placeItems: "center",
                fontSize: 14,
                fontWeight: 800,
                fontStretch: "115%",
                flex: "none",
              }}
            >
              IM
            </div>
          </div>
        </header>

        {/* TICKER */}
        <div
          className={`${MONO} ev-pad ev-ticker`}
          style={{
            height: 48,
            display: "flex",
            alignItems: "center",
            gap: 22,
            borderBottom: "1px solid rgba(255,255,255,.07)",
            fontSize: 12,
            letterSpacing: ".1em",
            textTransform: "uppercase",
            color: "#A9A3BE",
            whiteSpace: "nowrap",
            overflow: "hidden",
          }}
        >
          <span style={{ display: "flex", alignItems: "center", gap: 10, color: "#FF6DB4" }}>
            <Dot />
            Live pe platformă
          </span>
          <span>
            <span style={{ color: "#F4F1FA" }}>
              {all.filter((e) => e.status === "live").length}
            </span>{" "}
            on-sale live
          </span>
          <span style={{ color: "#4A4460" }}>/</span>
          <span>
            <span style={{ color: "#F4F1FA" }}>
              {drops.filter((e) => (e.dropIn ?? 0) < 604800).length}
            </span>{" "}
            drop-uri în 7 zile
          </span>
          <span style={{ color: "#4A4460" }}>/</span>
          <span>
            <span style={{ color: "#F4F1FA", fontVariantNumeric: "tabular-nums" }}>
              <Ticking render={(t) => fmt(48212 + Math.floor(t * 3.3))} />
            </span>{" "}
            bilete vândute azi
          </span>
          <span style={{ color: "#4A4460" }}>/</span>
          <span>
            <span style={{ color: ICE, fontVariantNumeric: "tabular-nums" }}>
              <Ticking render={(t) => fmt(2163 + Math.floor(t * 1.4))} />
            </span>{" "}
            boți opriți
          </span>

        </div>

        {/* PENTRU TINE */}
        <section id="pentru-tine" className="ev-pad" style={{ paddingTop: 56 }}>
          <div className="ev-split" style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 32 }}>
            <div>
              <div
                className={MONO}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  fontSize: 12,
                  letterSpacing: ".18em",
                  textTransform: "uppercase",
                  color: "#FF7AC0",
                }}
              >
                <Dot />
                Pentru tine · actualizat acum
              </div>
              <div
                className="ev-h1"
                style={{
                  marginTop: 16,
                  fontWeight: 800,
                  fontStretch: "125%",
                  lineHeight: 0.88,
                  letterSpacing: "-.025em",
                }}
              >
                SALUT, IOANA<span style={{ color: PINK }}>.</span>
              </div>
              <p
                style={{
                  margin: "18px 0 0",
                  maxWidth: 580,
                  fontSize: 16,
                  lineHeight: 1.5,
                  color: "#C9C3DB",
                }}
              >
                Recomandări din ce asculți, unde merg prietenii tăi și cât de
                repede se vând biletele.
              </p>
            </div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 12 }}>
              <div
                className={MONO}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "10px 16px",
                  borderRadius: 999,
                  background: "rgba(143,211,255,.08)",
                  boxShadow: "inset 0 0 0 1px rgba(143,211,255,.3)",
                  fontSize: 12,
                  letterSpacing: ".1em",
                  color: ICE,
                }}
              >
                <Dot color={ICE} />
                SPOTIFY CONECTAT · 1.284 ORE ASCULTATE ÎN 2026
              </div>
              <div
                className={`${MONO} ev-hide-md`}
                style={{ display: "none", gap: 6, fontSize: 11, letterSpacing: ".08em", color: "#D6D1E6" }}
              >
                {[
                  ["#1", "SORA NOAPTE"],
                  ["#2", "ANA DUNĂRE"],
                  ["#3", "KOSMA"],
                  ["#4", "ALBATROS SISTEM"],
                ].map(([rank, name]) => (
                  <span
                    key={name}
                    style={{ padding: "7px 12px", borderRadius: 999, background: "rgba(255,255,255,.05)" }}
                  >
                    <span style={{ color: "#8E87A8" }}>{rank} </span>
                    {name}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* BARA AI */}
          <div
            className="ev-aibar"
            style={{
              marginTop: 24,
              boxSizing: "border-box",
              borderRadius: 999,
              background: "#120E20",
              boxShadow: "inset 0 0 0 1px rgba(255,255,255,.12)",
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "0 8px 0 20px",
            }}
          >
            <span style={{ fontSize: 15, color: "#FF6DB4", flex: "none" }}>✦</span>
            <input
              value={q}
              onChange={(event) => setQ(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") submit(q);
              }}
              placeholder="Descrie ce vrei să faci"
              style={{
                flex: 1,
                minWidth: 0,
                height: "100%",
                background: "transparent",
                border: 0,
                outline: "none",
                color: "#F4F1FA",
                fontFamily: "inherit",
                fontSize: 15,
              }}
            />
            <button
              type="button"
              onClick={() => submit(q)}
              style={{
                height: 40,
                padding: "0 18px",
                borderRadius: 999,
                background: PINK,
                color: "#fff",
                display: "flex",
                alignItems: "center",
                gap: 8,
                fontSize: 12,
                fontWeight: 800,
                letterSpacing: ".06em",
                cursor: "pointer",
                border: "none",
                fontFamily: "inherit",
                whiteSpace: "nowrap",
              }}
            >
              CAUTĂ <span style={{ fontSize: 14 }}>→</span>
            </button>
          </div>

          <div style={{ marginTop: 14, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span
              className={MONO}
              style={{ marginRight: 4, fontSize: 11, letterSpacing: ".14em", color: "#8E87A8" }}
            >
              ÎNCEARCĂ:
            </span>
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => submit(s)}
                className="ev-sug"
                style={{
                  height: 34,
                  padding: "0 14px",
                  borderRadius: 999,
                  display: "flex",
                  alignItems: "center",
                  fontSize: 13.5,
                  color: "#D6D1E6",
                  background: "rgba(255,255,255,.04)",
                  boxShadow: "inset 0 0 0 1px rgba(255,255,255,.1)",
                  cursor: "pointer",
                  border: "none",
                  fontFamily: "inherit",
                }}
              >
                „{s}”
              </button>
            ))}
            {sq && (
              <button
                type="button"
                onClick={() => {
                  setQ("");
                  setSq("");
                  setThinking(false);
                }}
                className={MONO}
                style={{
                  marginLeft: "auto",
                  height: 34,
                  padding: "0 14px",
                  borderRadius: 999,
                  display: "flex",
                  alignItems: "center",
                  fontSize: 11,
                  letterSpacing: ".12em",
                  color: "#C9C3DB",
                  boxShadow: "inset 0 0 0 1px rgba(255,255,255,.18)",
                  cursor: "pointer",
                  border: "none",
                  background: "transparent",
                  fontFamily: "inherit",
                }}
              >
                × ÎNAPOI LA RECOMANDĂRI
              </button>
            )}
          </div>

          {/* FEED */}
          {!sq && (
            <div className="ev-feed" style={{ marginTop: 28, display: "grid", gap: 24, alignItems: "stretch" }}>
              <div
                className="ev-topcard"
                style={{
                  borderRadius: 32,
                  background:
                    "radial-gradient(70% 60% at 100% 0%,rgba(255,45,149,.14),transparent 60%),#110D1E",
                  boxShadow: "inset 0 0 0 1px rgba(255,255,255,.08)",
                  padding: 12,
                  display: "grid",
                  gap: 28,
                }}
              >
                <div
                  className="ev-poster"
                  style={{
                    position: "relative",
                    borderRadius: 24,
                    overflow: "hidden",
                    background: tp.bg,
                  }}
                >
                  <div style={{ position: "absolute", inset: 0, background: tp.pattern }} />
                  <div
                    style={{
                      position: "absolute",
                      right: -90,
                      top: -90,
                      width: 320,
                      height: 320,
                      borderRadius: "50%",
                      background: tp.orb,
                    }}
                  />
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      background:
                        "linear-gradient(180deg,rgba(11,9,20,0) 40%,rgba(11,9,20,.8) 100%)",
                    }}
                  />
                  <div
                    style={{
                      position: "absolute",
                      left: 16,
                      top: 16,
                      minWidth: 60,
                      padding: "8px 10px 7px",
                      boxSizing: "border-box",
                      borderRadius: 12,
                      background: "#F4F1FA",
                      color: "#0B0914",
                      textAlign: "center",
                    }}
                  >
                    <div className={MONO} style={{ fontSize: 10, fontWeight: 700, letterSpacing: ".12em" }}>
                      {tp.mon}
                    </div>
                    <div style={{ marginTop: 2, fontSize: 24, fontWeight: 800, fontStretch: "112%", lineHeight: 1 }}>
                      {tp.dayNum}
                    </div>
                  </div>
                  <div
                    className="ev-poster-text"
                    style={{
                      position: "absolute",
                      left: 20,
                      right: 20,
                      bottom: 20,
                      fontWeight: 800,
                      fontStretch: "125%",
                      lineHeight: 0.86,
                      letterSpacing: "-.02em",
                      textTransform: "uppercase",
                      fontSize: `${Math.min(76, Math.floor(290 / (tpLongest * 0.8)))}px`,
                      color: "#F4F1FA",
                      textShadow: "0 0 50px rgba(143,211,255,.35)",
                    }}
                  >
                    {tp.poster}
                  </div>
                </div>

                <div style={{ padding: "24px 24px 16px 0", display: "flex", flexDirection: "column", minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 20 }}>
                    <div style={{ minWidth: 0 }}>
                      <div className={MONO} style={{ fontSize: 11, letterSpacing: ".18em", color: "#FF7AC0" }}>
                        CEL MAI BUN MATCH PENTRU TINE
                      </div>
                      <div style={{ marginTop: 14, fontSize: 28, fontWeight: 800, fontStretch: "120%", lineHeight: 1.05, letterSpacing: "-.01em" }}>
                        {tp.name}
                      </div>
                      <div className={MONO} style={{ marginTop: 12, fontSize: 12, letterSpacing: ".08em", lineHeight: 1.5, color: "#A9A3BE" }}>
                        {`${WD[tp.s.getDay()]} ${tp.s.getDate()} ${MON[tp.s.getMonth()].toUpperCase()} · ${tp.time} · ${tp.venue.toUpperCase()}, ${tp.city.toUpperCase()}`}
                      </div>
                    </div>
                    <span
                      className={MONO}
                      style={{
                        flex: "none",
                        padding: "8px 12px",
                        borderRadius: 999,
                        background: "rgba(255,45,149,.12)",
                        boxShadow: "inset 0 0 0 1px rgba(255,45,149,.45)",
                        color: "#FF6DB4",
                        fontSize: 11,
                        fontWeight: 700,
                        letterSpacing: ".1em",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {tp.m}% MATCH
                    </span>
                  </div>

                  <div className={MONO} style={{ marginTop: 28, fontSize: 11, letterSpacing: ".16em", color: "#8E87A8" }}>
                    DE CE ȚIE
                  </div>
                  <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 10 }}>
                    {(tp.rs ?? []).map((reason, k) => (
                      <div
                        key={reason}
                        style={{ display: "flex", gap: 14, alignItems: "baseline", fontSize: 16, lineHeight: 1.4, color: "#D6D1E6" }}
                      >
                        <span className={MONO} style={{ fontSize: 11, color: "#FF6DB4" }}>
                          0{k + 1}
                        </span>
                        {reason}
                      </div>
                    ))}
                  </div>

                  <div
                    style={{
                      marginTop: 24,
                      display: "flex",
                      alignItems: "center",
                      gap: 14,
                      padding: "16px 0",
                      borderTop: "1px solid rgba(255,255,255,.08)",
                      borderBottom: "1px solid rgba(255,255,255,.08)",
                      flexWrap: "wrap",
                    }}
                  >
                    <Avatars
                      list={(tp.fr ?? []).map((id, k) => ({
                        i: id,
                        c: FRIENDS[id].c,
                        ml: k ? "-10px" : "0",
                      }))}
                      size={34}
                    />
                    <span style={{ fontSize: 14, color: "#C9C3DB" }}>{tp.frLabel}</span>
                    <span
                      className={MONO}
                      style={{
                        marginLeft: "auto",
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        fontSize: 11.5,
                        letterSpacing: ".06em",
                        color: ICE,
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      <Dot color={ICE} />
                      {tp.watchLabel} acum
                    </span>
                  </div>

                  <div
                    className={MONO}
                    style={{ marginTop: 16, display: "flex", alignItems: "center", gap: 8, fontSize: 11.5, letterSpacing: ".08em", color: tp.sColor }}
                  >
                    <span style={{ width: 7, height: 7, borderRadius: "50%", background: tp.sDot }} />
                    {tp.sLabel}
                  </div>
                  <div style={{ marginTop: 10, height: 4, borderRadius: 99, background: "rgba(255,255,255,.08)", overflow: "hidden" }}>
                    <div style={{ height: "100%", borderRadius: 99, width: tp.barW, background: tp.barBg }} />
                  </div>

                  <div
                    style={{
                      marginTop: 18,
                      display: "flex",
                      alignItems: "center",
                      gap: 16,
                      padding: "16px 18px",
                      borderRadius: 16,
                      background: "rgba(143,211,255,.06)",
                      boxShadow: "inset 0 0 0 1px rgba(143,211,255,.25)",
                    }}
                  >
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className={MONO} style={{ fontSize: 10.5, letterSpacing: ".14em", color: ICE }}>
                        PACHET COMPLET DIN BUCUREȘTI
                      </div>
                      <div style={{ marginTop: 4, fontSize: 15, fontWeight: 600, color: "#F4F1FA" }}>
                        {tp.pkg}
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: 24, fontWeight: 800, fontStretch: "115%", lineHeight: 1 }}>
                        {tp.pkgP} LEI
                      </div>
                      <div className={MONO} style={{ marginTop: 3, fontSize: 10, letterSpacing: ".1em", color: "#A9A3BE" }}>
                        / PERSOANĂ
                      </div>
                    </div>
                  </div>

                  <div style={{ marginTop: "auto", paddingTop: 20, display: "flex", gap: 10, flexWrap: "wrap" }}>
                    <div
                      style={{
                        position: "relative",
                        overflow: "hidden",
                        flex: 1,
                        minWidth: 220,
                        height: 60,
                        borderRadius: 999,
                        background: PINK,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 10,
                        fontSize: 16,
                        fontWeight: 800,
                        fontStretch: "115%",
                        letterSpacing: ".03em",
                        color: "#fff",
                        boxShadow:
                          "0 20px 50px -14px rgba(255,45,149,.75),inset 0 1px 0 rgba(255,255,255,.35)",
                        cursor: "pointer",
                      }}
                    >
                      <Shine />
                      <span style={{ position: "relative" }}>CUMPĂRĂ · {tp.priceVal}</span>
                    </div>
                    <a
                      href="#gasca"
                      className="nb-ghost"
                      style={{
                        height: 60,
                        padding: "0 24px",
                        borderRadius: 999,
                        boxShadow: "inset 0 0 0 1px rgba(255,255,255,.22)",
                        display: "flex",
                        alignItems: "center",
                        fontSize: 15,
                        fontWeight: 800,
                        fontStretch: "115%",
                        letterSpacing: ".04em",
                        color: "#F4F1FA",
                      }}
                    >
                      MERGI CU GAȘCA
                    </a>
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", padding: "4px 4px 2px" }}>
                  <div style={{ fontSize: 17, fontWeight: 800, fontStretch: "125%" }}>
                    ÎNCĂ PENTRU TINE
                  </div>
                  <a href="#evenimente" className={MONO} style={{ fontSize: 11, letterSpacing: ".12em" }}>
                    VEZI TOT →
                  </a>
                </div>
                {feedRest.map((e) => (
                  <div
                    key={e.id}
                    className="ev-row"
                    style={{
                      flex: 1,
                      display: "grid",
                      gridTemplateColumns: "96px minmax(0,1fr)",
                      gap: 16,
                      padding: 12,
                      borderRadius: 22,
                      background: "#110D1E",
                      boxShadow: "inset 0 0 0 1px rgba(255,255,255,.07)",
                      cursor: "pointer",
                    }}
                  >
                    <div style={{ position: "relative", minHeight: 116, borderRadius: 14, overflow: "hidden", background: e.bg }}>
                      <div style={{ position: "absolute", inset: 0, background: e.pattern }} />
                      <div
                        style={{
                          position: "absolute",
                          right: -30,
                          top: -30,
                          width: 100,
                          height: 100,
                          borderRadius: "50%",
                          background: e.orb,
                        }}
                      />
                      <div className={MONO} style={{ position: "absolute", left: 8, bottom: 8, fontSize: 10.5, fontWeight: 700, color: "#F4F1FA" }}>
                        {e.mon} {e.dayNum}
                      </div>
                    </div>
                    <div style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 5, padding: "2px 4px 0 0" }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                        <span className={MONO} style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".08em", color: e.matchColor }}>
                          {e.matchLabel}
                        </span>
                        <span className={MONO} style={{ fontSize: 11, color: ICE, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>
                          {e.watchLabel}
                        </span>
                      </div>
                      <div style={{ fontSize: 18, fontWeight: 800, fontStretch: "112%", lineHeight: 1.15, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {e.name}
                      </div>
                      <div style={{ fontSize: 13.5, lineHeight: 1.4, color: "#A9A3BE" }}>
                        {e.why ?? e.frLabel}
                      </div>
                      <div style={{ marginTop: "auto", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                          <Avatars list={e.av} />
                          <span style={{ fontSize: 12, color: "#C9C3DB", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                            {e.frLabel}
                          </span>
                        </div>
                        <span style={{ fontSize: 15, fontWeight: 800, fontStretch: "110%", whiteSpace: "nowrap" }}>
                          {e.priceVal}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* AI: se gândește */}
          {sq && thinking && (
            <div
              style={{
                marginTop: 28,
                height: 420,
                borderRadius: 32,
                background:
                  "radial-gradient(60% 80% at 50% 50%,rgba(139,108,255,.12),transparent 70%),#110D1E",
                boxShadow: "inset 0 0 0 1px rgba(255,255,255,.08)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 18,
                textAlign: "center",
                padding: "0 24px",
              }}
            >
              <div style={{ fontSize: 44, color: "#FF6DB4", animation: "evBlink 1s ease-in-out infinite" }}>
                ✦
              </div>
              <div className={MONO} style={{ fontSize: 13, letterSpacing: ".16em", color: "#C9C3DB" }}>
                CAUT PRIN 18 EVENIMENTE, MUZICA TA ȘI PLANURILE PRIETENILOR…
              </div>
            </div>
          )}

          {/* AI: rezultate */}
          {sq && !thinking && ai && (
            <div
              style={{
                marginTop: 28,
                borderRadius: 32,
                background:
                  "radial-gradient(60% 80% at 0% 0%,rgba(139,108,255,.14),transparent 60%),#110D1E",
                boxShadow: "inset 0 0 0 1px rgba(255,255,255,.08)",
                padding: "clamp(18px, 2.4vw, 32px)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <span className={MONO} style={{ marginRight: 6, fontSize: 11, letterSpacing: ".16em", color: "#8E87A8" }}>
                  AM ÎNȚELES
                </span>
                {ai.intents.map((it) => (
                  <span
                    key={it.k + it.v}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      height: 34,
                      padding: "0 14px",
                      borderRadius: 999,
                      background: "rgba(255,45,149,.08)",
                      boxShadow: "inset 0 0 0 1px rgba(255,45,149,.35)",
                    }}
                  >
                    <span className={MONO} style={{ fontSize: 10, letterSpacing: ".14em", color: "#FF7AC0" }}>
                      {it.k}
                    </span>
                    <span style={{ fontSize: 14, fontWeight: 700 }}>{it.v}</span>
                  </span>
                ))}
              </div>
              <div style={{ marginTop: 22, display: "flex", gap: 16, alignItems: "flex-start" }}>
                <span style={{ fontSize: 24, lineHeight: 1.35, color: "#FF6DB4" }}>✦</span>
                <p
                  className="ev-ai-text"
                  style={{ margin: 0, maxWidth: 1000, lineHeight: 1.4, fontWeight: 500, color: "#F4F1FA" }}
                >
                  {ai.text}
                </p>
              </div>
              <div className="ev-4" style={{ marginTop: 28, display: "grid", gap: 16 }}>
                {ai.results.map((e) => (
                  <div
                    key={e.id}
                    className="ev-card"
                    style={{
                      borderRadius: 22,
                      background: "rgba(255,255,255,.025)",
                      boxShadow: "inset 0 0 0 1px rgba(255,255,255,.08)",
                      padding: 10,
                      display: "flex",
                      flexDirection: "column",
                      cursor: "pointer",
                    }}
                  >
                    <div style={{ position: "relative", height: 180, borderRadius: 16, overflow: "hidden", background: e.bg }}>
                      <div style={{ position: "absolute", inset: 0, background: e.pattern }} />
                      <div
                        style={{
                          position: "absolute",
                          right: -60,
                          top: -60,
                          width: 190,
                          height: 190,
                          borderRadius: "50%",
                          background: e.orb,
                        }}
                      />
                      <div
                        style={{
                          position: "absolute",
                          inset: 0,
                          background: "linear-gradient(180deg,rgba(11,9,20,0) 35%,rgba(11,9,20,.75) 100%)",
                        }}
                      />
                      <div
                        className={MONO}
                        style={{
                          position: "absolute",
                          left: 12,
                          top: 12,
                          padding: "6px 10px",
                          borderRadius: 999,
                          background: "rgba(11,9,20,.72)",
                          fontSize: 10,
                          fontWeight: 700,
                          letterSpacing: ".1em",
                          color: e.tagColor,
                        }}
                      >
                        {e.tag}
                      </div>
                      <div
                        className="ev-poster-text"
                        style={{
                          position: "absolute",
                          left: 14,
                          right: 14,
                          bottom: 12,
                          fontWeight: 800,
                          fontStretch: "125%",
                          lineHeight: 0.88,
                          letterSpacing: "-.02em",
                          textTransform: "uppercase",
                          fontSize: e.pSize,
                          color: e.pColor,
                        }}
                      >
                        {e.poster}
                      </div>
                    </div>
                    <div style={{ padding: "14px 8px 6px", display: "flex", flexDirection: "column", gap: 6, flex: 1 }}>
                      <div className={MONO} style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 11, letterSpacing: ".06em" }}>
                        <span style={{ fontWeight: 700, color: e.matchColor }}>{e.matchLabel}</span>
                        <span style={{ color: "#A9A3BE" }}>{e.dateLabel}</span>
                      </div>
                      <div style={{ fontSize: 17, fontWeight: 800, fontStretch: "112%", lineHeight: 1.15 }}>
                        {e.name}
                      </div>
                      <div style={{ fontSize: 13, lineHeight: 1.4, color: "#A9A3BE" }}>{e.why}</div>
                      <div style={{ marginTop: "auto", paddingTop: 8, display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                        <span className={MONO} style={{ fontSize: 11, color: "#C9C3DB" }}>{e.city}</span>
                        <span style={{ fontSize: 18, fontWeight: 800, fontStretch: "115%" }}>{e.priceVal}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* LIVE ACUM */}
        <section className="ev-pad ev-live" style={{ paddingTop: 56, display: "grid", gap: 24, alignItems: "stretch" }}>
          <div
            className="ev-hero"
            style={{
              position: "relative",
              borderRadius: 32,
              overflow: "hidden",
              background: "linear-gradient(160deg,#1E1446 0%,#150F33 50%,#0D0A1C 100%)",
              boxShadow: "inset 0 0 0 1px rgba(255,255,255,.08)",
            }}
          >
            <Blob
              style={{
                left: -160,
                top: -200,
                width: 560,
                height: 560,
                background: "radial-gradient(circle, rgba(255,45,149,.5), transparent 65%)",
              }}
            />
            <Blob
              style={{
                left: 260,
                top: 240,
                width: 620,
                height: 460,
                background: "radial-gradient(circle, rgba(110,76,255,.4), transparent 65%)",
              }}
            />
            <div
              style={{
                position: "absolute",
                right: -120,
                top: 70,
                width: 560,
                height: 560,
                borderRadius: "50%",
                background:
                  "radial-gradient(circle at 30% 26%,#4B3396 0%,#271A62 26%,#140D33 55%,#0B0914 78%)",
                boxShadow:
                  "inset 26px 20px 64px rgba(255,45,149,.55),inset 6px 4px 14px rgba(255,170,214,.35),-50px -24px 160px rgba(255,45,149,.25)",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  borderRadius: "50%",
                  background:
                    "repeating-linear-gradient(-16deg,rgba(255,255,255,.035) 0 3px,transparent 3px 24px)",
                }}
              />
            </div>
            <div
              style={{
                position: "absolute",
                inset: 0,
                background:
                  "linear-gradient(90deg,rgba(13,10,28,.8) 0%,rgba(13,10,28,.35) 45%,rgba(13,10,28,0) 70%)",
                pointerEvents: "none",
              }}
            />

            <div
              style={{
                position: "relative",
                zIndex: 2,
                height: "100%",
                boxSizing: "border-box",
                padding: "clamp(20px,3vw,40px) clamp(18px,3.4vw,48px)",
                display: "flex",
                flexDirection: "column",
              }}
            >
              <div
                className={MONO}
                style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 12, letterSpacing: ".16em", textTransform: "uppercase", flexWrap: "wrap" }}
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
                  Live acum · on-sale deschis
                </span>
                <span style={{ color: "#D6D1E6" }}>14–17 aug 2027 · Costinești</span>
              </div>
              <div
                className="ev-hero-title"
                style={{ marginTop: "auto", fontWeight: 800, fontStretch: "125%", lineHeight: 0.88, letterSpacing: "-.025em" }}
              >
                <div style={{ textShadow: "0 10px 50px rgba(11,9,20,.7)" }}>PROMENADA</div>
                <div style={{ color: PINK, textShadow: "0 0 70px rgba(255,45,149,.45)" }}>
                  NIBIRU 2027
                </div>
              </div>
              <div style={{ marginTop: 32, display: "flex", gap: 44, flexWrap: "wrap" }}>
                {[
                  ["În coadă acum", <Ticking key="q" render={(t) => fmt(queueAt(t))} />] as [string, React.ReactNode],
                  ["Intră pe secundă", "250"] as [string, React.ReactNode],
                  ["Bilete rămase", <Ticking key="s" render={(t) => fmt(37617 - 7 * Math.floor(t % 900))} />] as [string, React.ReactNode],
                ].map(([label, value]) => (
                  <div key={label}>
                    <div className={MONO} style={{ fontSize: 11, letterSpacing: ".16em", textTransform: "uppercase", color: "#A9A3BE" }}>
                      {label}
                    </div>
                    <div style={{ marginTop: 8, fontSize: 28, fontWeight: 800, fontStretch: "115%", lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>
                      {value}
                    </div>
                  </div>
                ))}
              </div>
              <div style={{ marginTop: 32, display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                <Link
                  href="/"
                  style={{
                    position: "relative",
                    overflow: "hidden",
                    height: 64,
                    padding: "0 32px",
                    borderRadius: 999,
                    background: PINK,
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    fontSize: 17,
                    fontWeight: 800,
                    fontStretch: "115%",
                    letterSpacing: ".03em",
                    color: "#fff",
                    boxShadow:
                      "0 20px 50px -14px rgba(255,45,149,.75),inset 0 1px 0 rgba(255,255,255,.35)",
                  }}
                >
                  <Shine />
                  <span style={{ position: "relative" }}>INTRĂ ÎN COADĂ</span>
                  <span style={{ position: "relative", fontSize: 20 }}>→</span>
                </Link>
                <div
                  className="nb-ghost"
                  style={{
                    height: 64,
                    padding: "0 26px",
                    borderRadius: 999,
                    boxShadow: "inset 0 0 0 1px rgba(255,255,255,.22)",
                    display: "flex",
                    alignItems: "center",
                    fontSize: 15,
                    fontWeight: 800,
                    fontStretch: "115%",
                    letterSpacing: ".04em",
                    cursor: "pointer",
                  }}
                >
                  DETALII
                </div>
                <div className={MONO} style={{ marginLeft: 14, fontSize: 12, letterSpacing: ".12em", color: "#A9A3BE" }}>
                  DE LA{" "}
                  <span
                    style={{
                      fontFamily: "var(--font-display), sans-serif",
                      fontSize: 24,
                      fontWeight: 800,
                      fontStretch: "115%",
                      color: "#F4F1FA",
                      letterSpacing: 0,
                    }}
                  >
                    299 LEI
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* DROP-URI */}
          <div
            style={{
              borderRadius: 32,
              background:
                "radial-gradient(100% 60% at 100% 0%,rgba(143,211,255,.12),transparent 60%),#110D1E",
              boxShadow: "inset 0 0 0 1px rgba(255,255,255,.07)",
              padding: 28,
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 12 }}>
              <div style={{ fontSize: 18, fontWeight: 800, fontStretch: "125%" }}>URMEAZĂ DROP-URI</div>
              <div className={MONO} style={{ fontSize: 11, letterSpacing: ".14em", color: "#8E87A8" }}>
                {drops.filter((e) => (e.dropIn ?? 0) < 604800).length} ÎN 7 ZILE
              </div>
            </div>
            <div
              style={{
                marginTop: 20,
                borderRadius: 22,
                padding: 20,
                background: "rgba(143,211,255,.06)",
                boxShadow: "inset 0 0 0 1px rgba(143,211,255,.28)",
              }}
            >
              <div style={{ display: "grid", gridTemplateColumns: "52px minmax(0,1fr)", gap: 14, alignItems: "center" }}>
                <div style={{ position: "relative", width: 52, height: 52, borderRadius: 12, overflow: "hidden", background: dropMain.bg }}>
                  <div style={{ position: "absolute", inset: 0, background: dropMain.pattern }} />
                  <div
                    style={{
                      position: "absolute",
                      right: -16,
                      top: -16,
                      width: 44,
                      height: 44,
                      borderRadius: "50%",
                      background: dropMain.orb,
                    }}
                  />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 16, fontWeight: 800, fontStretch: "112%", lineHeight: 1.2 }}>
                    {dropMain.name}
                  </div>
                  <div className={MONO} style={{ marginTop: 4, fontSize: 11.5, color: "#A9A3BE" }}>
                    {dropMain.dateLabel} · {dropMain.dropNote}
                  </div>
                </div>
              </div>
              <div style={{ marginTop: 18, display: "grid", gridTemplateColumns: "repeat(4,minmax(0,1fr))", gap: 8 }}>
                {dropUnits.map((l) => (
                  <div
                    key={l}
                    style={{
                      borderRadius: 12,
                      background: "rgba(11,9,20,.55)",
                      boxShadow: "inset 0 0 0 1px rgba(255,255,255,.07)",
                      padding: "10px 0 8px",
                      textAlign: "center",
                    }}
                  >
                    <div style={{ fontSize: 24, fontWeight: 800, fontStretch: "112%", lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>
                      <Ticking render={(t) => p2(dropValue(t, l))} />
                    </div>
                    <div className={MONO} style={{ marginTop: 6, fontSize: 10, letterSpacing: ".14em", color: "#8E87A8" }}>
                      {l}
                    </div>
                  </div>
                ))}
              </div>
              <div
                style={{
                  marginTop: 14,
                  height: 52,
                  borderRadius: 999,
                  background: ICE,
                  color: "#0B0914",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 10,
                  fontSize: 15,
                  fontWeight: 800,
                  fontStretch: "115%",
                  letterSpacing: ".04em",
                  cursor: "pointer",
                  boxShadow: "0 16px 40px -14px rgba(143,211,255,.6)",
                }}
              >
                INTRĂ ÎN PRE-COADĂ
              </div>
            </div>
            <div style={{ marginTop: 12, display: "flex", flexDirection: "column" }}>
              {drops.slice(1).map((d) => (
                <div
                  key={d.id}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "44px minmax(0,1fr) auto",
                    gap: 14,
                    alignItems: "center",
                    padding: "14px 4px",
                    borderBottom: "1px solid rgba(255,255,255,.07)",
                  }}
                >
                  <div style={{ position: "relative", width: 44, height: 44, borderRadius: 10, overflow: "hidden", background: d.bg }}>
                    <div style={{ position: "absolute", inset: 0, background: d.pattern }} />
                    <div
                      style={{
                        position: "absolute",
                        right: -14,
                        top: -14,
                        width: 38,
                        height: 38,
                        borderRadius: "50%",
                        background: d.orb,
                      }}
                    />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 15, fontWeight: 800, fontStretch: "110%", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {d.name}
                    </div>
                    <div className={MONO} style={{ marginTop: 3, fontSize: 11, color: "#A9A3BE" }}>
                      {d.dateLabel}
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div className={MONO} style={{ fontSize: 13, fontWeight: 700, color: ICE, fontVariantNumeric: "tabular-nums" }}>
                      <Ticking render={(t) => countdown((d.dropIn ?? 0) - t)} />
                    </div>
                    <div className={MONO} style={{ marginTop: 5, fontSize: 10, letterSpacing: ".12em", color: "#C9C3DB", cursor: "pointer" }}>
                      AMINTEȘTE-MI
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className={MONO} style={{ marginTop: "auto", paddingTop: 18, fontSize: 12, lineHeight: 1.6, color: "#A9A3BE" }}>
              Pre-coada se deschide cu 30 de minute înainte. La ora 0 ordinea se
              trage la sorți — nu contează cine a apăsat primul.
            </div>
          </div>
        </section>

        {/* HARTA LIVE */}
        <section id="harta" className="ev-pad" style={{ paddingTop: 56 }}>
          <div className="ev-split" style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 24 }}>
            {sectionTitle("Unde se întâmplă acum", "HARTA LIVE")}
            <div className={MONO} style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 12, letterSpacing: ".12em", color: "#C9C3DB" }}>
              <Dot color={ICE} />
              <span style={{ color: "#F4F1FA", fontVariantNumeric: "tabular-nums" }}>{totalWatch}</span>{" "}
              OAMENI URMĂRESC EVENIMENTE ACUM
            </div>
          </div>
          <div className="ev-map" style={{ marginTop: 24, display: "grid", gap: 24 }}>
            <div
              className="ev-mapbox"
              style={{
                position: "relative",
                borderRadius: 28,
                overflow: "hidden",
                background:
                  "radial-gradient(50% 60% at 100% 75%,rgba(143,211,255,.09),transparent 70%),#0D0A18",
                boxShadow: "inset 0 0 0 1px rgba(255,255,255,.07)",
              }}
            >
              {mapOn ? (
                <>
                  <Script src="/ro-live-map.js" strategy="afterInteractive" />
                  {mapNode}
                  <div
                    className={MONO}
                    style={{ position: "absolute", left: 24, top: 22, fontSize: 11, letterSpacing: ".16em", color: "#8E87A8", pointerEvents: "none" }}
                  >
                    ROMÂNIA · VARA 2027 · TRECI CU MOUSE-UL PESTE UN ORAȘ
                  </div>
                </>
              ) : (
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 14,
                    padding: 24,
                    textAlign: "center",
                  }}
                >
                  <div className={MONO} style={{ fontSize: 11, letterSpacing: ".16em", color: "#8E87A8" }}>
                    HARTA CERERII · {Object.keys(GEO).length} ORAȘE
                  </div>
                  <button
                    type="button"
                    onClick={() => setMapOn(true)}
                    style={{
                      height: 48,
                      padding: "0 24px",
                      borderRadius: 999,
                      border: "none",
                      background: ICE,
                      color: "#0B0914",
                      fontFamily: "inherit",
                      fontSize: 13,
                      fontWeight: 800,
                      fontStretch: "115%",
                      letterSpacing: ".04em",
                      cursor: "pointer",
                    }}
                  >
                    ARATĂ HARTA LIVE
                  </button>
                  <div className={MONO} style={{ fontSize: 10.5, lineHeight: 1.6, color: "#8E87A8", maxWidth: 320 }}>
                    se încarcă la cerere: d3 plus geometria țării. Clasamentul din
                    dreapta merge și fără ea.
                  </div>
                </div>
              )}
              <div
                className={`${MONO} ev-legend`}
                style={{
                  position: "absolute",
                  left: 24,
                  bottom: 22,
                  display: "flex",
                  gap: 18,
                  fontSize: 11,
                  letterSpacing: ".1em",
                  color: "#A9A3BE",
                  pointerEvents: "none",
                  flexWrap: "wrap",
                }}
              >
                {[
                  [PINK, "ON-SALE LIVE"],
                  [ICE, "DROP CURÂND"],
                  ["#8B6CFF", "ÎN VÂNZARE"],
                ].map(([color, label]) => (
                  <span key={label} style={{ display: "flex", alignItems: "center", gap: 7 }}>
                    <span style={{ width: 8, height: 8, borderRadius: "50%", background: color }} />
                    {label}
                  </span>
                ))}
                <span style={{ color: "#8E87A8" }}>MĂRIMEA = CÂȚI URMĂRESC</span>
              </div>
            </div>
            <div style={{ borderRadius: 28, background: "#110D1E", boxShadow: "inset 0 0 0 1px rgba(255,255,255,.07)", padding: 28 }}>
              <div style={{ fontSize: 18, fontWeight: 800, fontStretch: "125%" }}>CEREREA ÎN TIMP REAL</div>
              <div className={MONO} style={{ marginTop: 6, fontSize: 11, letterSpacing: ".1em", lineHeight: 1.5, color: "#8E87A8" }}>
                OAMENI PE PAGINA EVENIMENTULUI, ACUM
              </div>
              <div style={{ marginTop: 14, display: "flex", flexDirection: "column" }}>
                {byWatch.slice(0, 5).map((e, k) => (
                  <div
                    key={e.id}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "26px minmax(0,1fr) auto",
                      gap: 12,
                      alignItems: "center",
                      padding: "13px 0",
                      borderBottom: "1px solid rgba(255,255,255,.07)",
                    }}
                  >
                    <span className={MONO} style={{ fontSize: 11, color: "#8E87A8" }}>{p2(k + 1)}</span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                        <span style={{ fontSize: 15, fontWeight: 800, fontStretch: "110%", whiteSpace: "nowrap" }}>
                          {e.short}
                        </span>
                        <span className={MONO} style={{ fontSize: 10.5, color: "#A9A3BE", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                          {e.city}
                        </span>
                      </div>
                      <div style={{ marginTop: 7, height: 4, borderRadius: 99, background: "rgba(255,255,255,.06)", overflow: "hidden" }}>
                        <div
                          style={{
                            height: "100%",
                            borderRadius: 99,
                            transition: "width .5s",
                            width: `${((Math.sqrt(e.wl) / maxWatch) * 100).toFixed(1)}%`,
                            background: e.hue,
                          }}
                        />
                      </div>
                    </div>
                    <span style={{ fontSize: 18, fontWeight: 800, fontStretch: "110%", fontVariantNumeric: "tabular-nums" }}>
                      {fmt(e.wl)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* MERGI CU GAȘCA */}
        <section id="gasca" className="ev-pad" style={{ paddingTop: 56 }}>
          <div className="ev-split" style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 24 }}>
            {sectionTitle("Cumpărare în grup · plată împărțită", "MERGI CU GAȘCA")}
            <div className={MONO} style={{ fontSize: 12, letterSpacing: ".12em", color: "#A9A3BE" }}>
              EXEMPLU · BEACH, PLEASE! 2027 · 8–11 IULIE
            </div>
          </div>
          <div className="ev-crew" style={{ marginTop: 24, display: "grid", gap: 24, alignItems: "stretch" }}>
            <div
              style={{
                borderRadius: 28,
                background: "radial-gradient(80% 50% at 0% 0%,rgba(143,211,255,.1),transparent 60%),#110D1E",
                boxShadow: "inset 0 0 0 1px rgba(255,255,255,.07)",
                padding: "clamp(20px,2.6vw,32px)",
                display: "flex",
                flexDirection: "column",
              }}
            >
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 20 }}>
                <div>
                  <div className={MONO} style={{ fontSize: 11, letterSpacing: ".16em", color: ICE }}>
                    GAȘCA TA
                  </div>
                  <div style={{ marginTop: 10, fontSize: 21, fontWeight: 800, fontStretch: "125%", lineHeight: 1.05 }}>
                    4 OAMENI,
                    <br />O SINGURĂ COMANDĂ
                  </div>
                </div>
                <div
                  style={{
                    padding: "12px 16px",
                    borderRadius: 16,
                    background: "rgba(255,45,149,.1)",
                    boxShadow: "inset 0 0 0 1px rgba(255,45,149,.4)",
                    textAlign: "right",
                  }}
                >
                  <div className={MONO} style={{ fontSize: 10, letterSpacing: ".14em", color: "#FF7AC0" }}>
                    LOCURI ȚINUTE
                  </div>
                  <div style={{ marginTop: 4, fontSize: 28, fontWeight: 800, fontStretch: "112%", lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>
                    <Ticking
                      render={(t) => {
                        const h = 899 - Math.floor(t % 900);
                        return `${Math.floor(h / 60)}:${p2(h % 60)}`;
                      }}
                    />
                  </div>
                </div>
              </div>

              <div style={{ marginTop: 26, display: "flex", gap: 6, height: 10 }}>
                {CREW.map(([id, , state]) => (
                  <div
                    key={id}
                    style={{
                      flex: 1,
                      borderRadius: 99,
                      background:
                        state === "paid" ? ICE : state === "paying" ? PINK : "rgba(255,255,255,.1)",
                      animation: state === "paying" ? "evBlink 1.2s ease-in-out infinite" : undefined,
                    }}
                  />
                ))}
              </div>
              <div className={MONO} style={{ marginTop: 10, fontSize: 11.5, letterSpacing: ".08em", color: "#A9A3BE" }}>
                2 DIN 4 AU PLĂTIT · {fmt(share * 2)} / {fmt(share * 4)} LEI
              </div>

              <div style={{ marginTop: 14, display: "flex", flexDirection: "column" }}>
                {CREW.map(([id, name, state]) => (
                  <div
                    key={id}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "44px minmax(0,1fr) auto",
                      gap: 14,
                      alignItems: "center",
                      padding: "12px 0",
                      borderBottom: "1px solid rgba(255,255,255,.07)",
                    }}
                  >
                    <span
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: "50%",
                        display: "grid",
                        placeItems: "center",
                        fontSize: 13,
                        fontWeight: 800,
                        color: "#0B0914",
                        background: FRIENDS[id].c,
                      }}
                    >
                      {id}
                    </span>
                    <div>
                      <div style={{ fontSize: 16, fontWeight: 700 }}>{name}</div>
                      <div
                        className={MONO}
                        style={{
                          marginTop: 4,
                          fontSize: 11,
                          letterSpacing: ".06em",
                          color: state === "paid" ? ICE : state === "paying" ? "#FF6DB4" : "#A9A3BE",
                        }}
                      >
                        {state === "paid"
                          ? `A PLĂTIT ${share} LEI`
                          : state === "paying"
                            ? "PLĂTEȘTE ACUM…"
                            : "INVITAT · N-A RĂSPUNS ÎNCĂ"}
                      </div>
                    </div>
                    <div
                      className={MONO}
                      style={{
                        height: 36,
                        minWidth: 36,
                        boxSizing: "border-box",
                        borderRadius: 999,
                        display: "grid",
                        placeItems: "center",
                        fontSize: 10.5,
                        fontWeight: 700,
                        letterSpacing: ".1em",
                        padding: state === "invited" ? "0 14px" : "0",
                        color: state === "paid" ? ICE : state === "paying" ? "#FF6DB4" : "#F4F1FA",
                        background:
                          state === "paid"
                            ? "rgba(143,211,255,.14)"
                            : state === "paying"
                              ? "rgba(255,45,149,.12)"
                              : "transparent",
                        boxShadow: state === "invited" ? "inset 0 0 0 1px rgba(255,255,255,.22)" : "none",
                      }}
                    >
                      {state === "paid" ? "✓" : state === "paying" ? "···" : "TRIMITE REMINDER"}
                    </div>
                  </div>
                ))}
              </div>

              <p style={{ margin: "18px 0 0", fontSize: 14, lineHeight: 1.55, color: "#A9A3BE" }}>
                Fiecare plătește doar partea lui. Dacă cineva nu plătește la timp,
                pierde doar locul lui — restul găștii rămâne cu biletele.
              </p>

              <div style={{ marginTop: "auto", paddingTop: 22, display: "flex", gap: 10, flexWrap: "wrap" }}>
                <div
                  className={MONO}
                  style={{
                    flex: 1,
                    minWidth: 220,
                    height: 52,
                    boxSizing: "border-box",
                    borderRadius: 999,
                    boxShadow: "inset 0 0 0 1px rgba(255,255,255,.14)",
                    padding: "0 7px 0 20px",
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    fontSize: 13,
                    color: "#D6D1E6",
                  }}
                >
                  eps.ro/g/K7Q2-BP
                  <span
                    style={{
                      marginLeft: "auto",
                      height: 38,
                      padding: "0 14px",
                      borderRadius: 999,
                      background: "rgba(255,255,255,.08)",
                      display: "grid",
                      placeItems: "center",
                      fontSize: 10.5,
                      letterSpacing: ".12em",
                      color: "#F4F1FA",
                      cursor: "pointer",
                    }}
                  >
                    COPIAZĂ
                  </span>
                </div>
                <div
                  style={{
                    height: 52,
                    padding: "0 22px",
                    borderRadius: 999,
                    background: "#F4F1FA",
                    color: "#0B0914",
                    display: "flex",
                    alignItems: "center",
                    fontSize: 14,
                    fontWeight: 800,
                    fontStretch: "115%",
                    letterSpacing: ".04em",
                    cursor: "pointer",
                  }}
                >
                  INVITĂ +
                </div>
              </div>
            </div>

            <div
              style={{
                borderRadius: 28,
                background: "radial-gradient(60% 50% at 100% 0%,rgba(255,45,149,.12),transparent 60%),#110D1E",
                boxShadow: "inset 0 0 0 1px rgba(255,255,255,.07)",
                padding: "clamp(20px,2.6vw,32px)",
                display: "flex",
                flexDirection: "column",
              }}
            >
              <div>
                <div className={MONO} style={{ fontSize: 11, letterSpacing: ".16em", color: "#FF7AC0" }}>
                  PACHET COMPLET · PE PERSOANĂ
                </div>
                <div style={{ marginTop: 10, fontSize: 21, fontWeight: 800, fontStretch: "125%", lineHeight: 1.05 }}>
                  BILET + DRUM + CAZARE
                </div>
              </div>
              <div className={MONO} style={{ marginTop: 24, fontSize: 11, letterSpacing: ".14em", color: "#8E87A8" }}>
                01 · BILET
              </div>
              {optionRow(TICKET_OPTIONS, pB, setPB)}
              <div className={MONO} style={{ marginTop: 22, fontSize: 11, letterSpacing: ".14em", color: "#8E87A8" }}>
                02 · TRANSPORT DIN BUCUREȘTI
              </div>
              {optionRow(TRANSPORT_OPTIONS, pT, setPT)}
              <div className={MONO} style={{ marginTop: 22, fontSize: 11, letterSpacing: ".14em", color: "#8E87A8" }}>
                03 · CAZARE · 4 NOPȚI
              </div>
              {optionRow(STAY_OPTIONS, pC, setPC)}

              <div
                className="ev-total"
                style={{
                  marginTop: 24,
                  display: "grid",
                  gap: 24,
                  alignItems: "center",
                  padding: "18px 18px 18px 24px",
                  borderRadius: 22,
                  background: "rgba(255,255,255,.04)",
                  boxShadow: "inset 0 0 0 1px rgba(255,255,255,.1)",
                }}
              >
                <div>
                  <div className={MONO} style={{ fontSize: 10.5, letterSpacing: ".14em", color: "#8E87A8" }}>
                    PE PERSOANĂ
                  </div>
                  <div style={{ marginTop: 4, fontSize: 30, fontWeight: 800, fontStretch: "115%", lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>
                    {share} LEI
                  </div>
                </div>
                <div className={MONO} style={{ fontSize: 12, lineHeight: 1.6, color: "#C9C3DB" }}>
                  × 4 PERSOANE = {fmt(share * 4)} LEI
                  <br />
                  <span style={{ color: "#8E87A8" }}>
                    sau 10 lei acum + 3 rate de {Math.ceil((share - 10) / 3)} lei
                  </span>
                </div>
                <div
                  style={{
                    position: "relative",
                    overflow: "hidden",
                    height: 60,
                    padding: "0 26px",
                    borderRadius: 999,
                    background: PINK,
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    fontSize: 15,
                    fontWeight: 800,
                    fontStretch: "115%",
                    letterSpacing: ".03em",
                    color: "#fff",
                    boxShadow:
                      "0 20px 50px -14px rgba(255,45,149,.75),inset 0 1px 0 rgba(255,255,255,.35)",
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                  }}
                >
                  <Shine />
                  <span style={{ position: "relative" }}>REZERVĂ PENTRU GAȘCĂ</span>
                  <span style={{ position: "relative", fontSize: 18 }}>→</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CALENDAR */}
        <section id="calendar" className="ev-pad" style={{ paddingTop: 56 }}>
          <div className="ev-split" style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 24, flexWrap: "wrap" }}>
            {sectionTitle("Vara 2027", "CALENDAR")}
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {MONTHS.map((m) => {
                const on = m === month;
                const count = inMonth(filtered, m).length;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setMonth(m);
                      setDay(firstDayWithEvent(filtered, m));
                    }}
                    style={{
                      height: 48,
                      padding: "0 10px 0 20px",
                      borderRadius: 999,
                      display: "flex",
                      alignItems: "center",
                      gap: 12,
                      cursor: "pointer",
                      border: "none",
                      fontFamily: "inherit",
                      fontSize: 15,
                      fontWeight: 800,
                      fontStretch: "115%",
                      letterSpacing: ".04em",
                      background: on ? "#F4F1FA" : "rgba(255,255,255,.04)",
                      color: on ? "#0B0914" : "#C9C3DB",
                      boxShadow: on
                        ? "0 14px 34px -14px rgba(244,241,250,.45)"
                        : "inset 0 0 0 1px rgba(255,255,255,.1)",
                    }}
                  >
                    {MS[m]}
                    <span
                      className={MONO}
                      style={{
                        minWidth: 28,
                        height: 28,
                        padding: "0 6px",
                        boxSizing: "border-box",
                        borderRadius: 999,
                        display: "grid",
                        placeItems: "center",
                        fontSize: 11,
                        fontWeight: 700,
                        background: on ? "#0B0914" : "rgba(255,255,255,.1)",
                        color: on ? "#F4F1FA" : "#C9C3DB",
                      }}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="ev-cal" style={{ marginTop: 24, display: "grid", gap: 24, alignItems: "start" }}>
            <div style={{ borderRadius: 28, background: "#110D1E", boxShadow: "inset 0 0 0 1px rgba(255,255,255,.07)", padding: 24 }}>
              <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", padding: "0 4px 18px" }}>
                <div style={{ fontSize: 24, fontWeight: 800, fontStretch: "125%" }}>
                  {MON[month].toUpperCase()} 2027
                </div>
                <div className={MONO} style={{ fontSize: 11, letterSpacing: ".14em", color: "#8E87A8" }}>
                  {pluralEvents(inMonth(filtered, month).length)}
                </div>
              </div>
              <div
                className={MONO}
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(7,minmax(0,1fr))",
                  gap: 6,
                  fontSize: 11,
                  letterSpacing: ".16em",
                  color: "#8E87A8",
                  paddingBottom: 8,
                }}
              >
                {["LU", "MA", "MI", "JO", "VI", "SÂ", "DU"].map((d, i) => (
                  <div key={d} style={{ paddingLeft: 10, color: i > 4 ? "#C9C3DB" : undefined }}>
                    {d}
                  </div>
                ))}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(7,minmax(0,1fr))", gap: 6 }}>
                {Array.from({ length: totalCells }, (_, i) => {
                  const dn = i - offset + 1;
                  if (dn < 1 || dn > dim) {
                    return <div key={i} style={{ minHeight: 112 }} />;
                  }
                  const evs = onDay(filtered, new Date(2027, month, dn));
                  const sel = dn === day;
                  const n = evs.length;
                  return (
                    <div
                      key={i}
                      onClick={() => setDay(dn)}
                      className="ev-cell"
                      style={{
                        minHeight: 112,
                        minWidth: 0,
                        boxSizing: "border-box",
                        borderRadius: 14,
                        padding: "10px 8px 8px",
                        display: "flex",
                        flexDirection: "column",
                        gap: 5,
                        transition: "background .2s, box-shadow .2s",
                        cursor: "pointer",
                        background: sel
                          ? "rgba(255,45,149,.12)"
                          : n
                            ? "rgba(255,255,255,.035)"
                            : "rgba(255,255,255,.012)",
                        boxShadow: sel
                          ? "inset 0 0 0 1.5px #FF2D95, 0 14px 34px -14px rgba(255,45,149,.7)"
                          : "inset 0 0 0 1px rgba(255,255,255,.06)",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 2px 2px" }}>
                        <span
                          style={{
                            fontSize: 16,
                            fontWeight: 800,
                            fontStretch: "110%",
                            fontVariantNumeric: "tabular-nums",
                            color: sel ? "#FF6DB4" : n ? "#F4F1FA" : "#8E87A8",
                          }}
                        >
                          {dn}
                        </span>
                        <span
                          style={{
                            width: 6,
                            height: 6,
                            borderRadius: "50%",
                            background: evs.some((e) => e.status === "live")
                              ? PINK
                              : evs.some((e) => e.status === "drop")
                                ? ICE
                                : "transparent",
                          }}
                        />
                      </div>
                      {evs.slice(0, 2).map((e) => (
                        <div
                          key={e.id}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 6,
                            minWidth: 0,
                            padding: "4px 7px",
                            borderRadius: 7,
                            fontSize: 11.5,
                            fontWeight: 700,
                            lineHeight: 1.2,
                            color: "#F4F1FA",
                            background: `${e.hue}2e`,
                          }}
                        >
                          <span style={{ width: 6, height: 6, borderRadius: "50%", flex: "none", background: e.hue }} />
                          <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                            {e.short}
                          </span>
                        </div>
                      ))}
                      {n > 2 && (
                        <span className={MONO} style={{ paddingLeft: 4, fontSize: 10.5, color: "#A9A3BE" }}>
                          +{n - 2} încă
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div
              className="ev-daypanel"
              style={{
                borderRadius: 28,
                background: "radial-gradient(90% 50% at 100% 0%,rgba(255,45,149,.16),transparent 60%),#110D1E",
                boxShadow: "inset 0 0 0 1px rgba(255,255,255,.07)",
                padding: 28,
              }}
            >
              <div className={MONO} style={{ fontSize: 12, letterSpacing: ".18em", color: "#FF7AC0" }}>
                {WD[selDate.getDay()]}
              </div>
              <div style={{ marginTop: 8, fontSize: 32, fontWeight: 800, fontStretch: "125%", lineHeight: 0.95, letterSpacing: "-.02em" }}>
                {day} {MON[month].toUpperCase()}
              </div>
              <div className={MONO} style={{ marginTop: 10, fontSize: 12, letterSpacing: ".1em", color: "#A9A3BE" }}>
                {pluralEvents(dayEvents.length)}
              </div>
              <div style={{ marginTop: 22, display: "flex", flexDirection: "column", gap: 10 }}>
                {dayEvents.map((e) => (
                  <div
                    key={e.id}
                    className="ev-row"
                    style={{
                      display: "grid",
                      gridTemplateColumns: "72px minmax(0,1fr)",
                      gap: 16,
                      padding: 12,
                      borderRadius: 18,
                      background: "rgba(255,255,255,.03)",
                      boxShadow: "inset 0 0 0 1px rgba(255,255,255,.08)",
                      cursor: "pointer",
                    }}
                  >
                    <div style={{ position: "relative", height: 92, borderRadius: 12, overflow: "hidden", background: e.bg }}>
                      <div style={{ position: "absolute", inset: 0, background: e.pattern }} />
                      <div
                        style={{
                          position: "absolute",
                          right: -24,
                          top: -24,
                          width: 80,
                          height: 80,
                          borderRadius: "50%",
                          background: e.orb,
                        }}
                      />
                      <div className={MONO} style={{ position: "absolute", left: 8, bottom: 7, fontSize: 11, fontWeight: 700, color: "#F4F1FA" }}>
                        {e.when}
                      </div>
                    </div>
                    <div style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 4, paddingTop: 2 }}>
                      <div className={MONO} style={{ fontSize: 11, letterSpacing: ".08em", color: "#A9A3BE", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {e.catU} · {e.city}
                      </div>
                      <div style={{ fontSize: 17, fontWeight: 800, fontStretch: "112%", lineHeight: 1.15 }}>
                        {e.name}
                      </div>
                      <div style={{ marginTop: "auto", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                        <span
                          className={MONO}
                          style={{ display: "flex", alignItems: "center", gap: 7, minWidth: 0, fontSize: 10.5, letterSpacing: ".08em", whiteSpace: "nowrap", color: e.sColor }}
                        >
                          <span style={{ width: 6, height: 6, borderRadius: "50%", flex: "none", background: e.sDot }} />
                          {e.sShort}
                        </span>
                        <span style={{ fontSize: 15, fontWeight: 800, fontStretch: "110%", whiteSpace: "nowrap" }}>
                          {e.priceVal}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
                {dayEvents.length === 0 && (
                  <div
                    style={{
                      padding: "28px 20px",
                      borderRadius: 18,
                      boxShadow: "inset 0 0 0 1px rgba(255,255,255,.08)",
                      fontSize: 15,
                      lineHeight: 1.5,
                      color: "#A9A3BE",
                      textAlign: "center",
                    }}
                  >
                    Nimic programat în ziua asta.
                    <br />
                    Alege o zi cu evenimente din calendar.
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* TOATE EVENIMENTELE */}
        <section id="evenimente" className="ev-pad" style={{ paddingTop: 56 }}>
          <div className="ev-split" style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 24, flexWrap: "wrap" }}>
            {sectionTitle(
              `${pluralEvents(filtered.length)} · iunie – septembrie 2027`,
              "TOATE EVENIMENTELE",
            )}
            <div
              className={MONO}
              style={{
                height: 44,
                padding: "0 18px",
                borderRadius: 999,
                boxShadow: "inset 0 0 0 1px rgba(255,255,255,.12)",
                display: "flex",
                alignItems: "center",
                gap: 10,
                fontSize: 12,
                letterSpacing: ".08em",
                color: "#C9C3DB",
                cursor: "pointer",
              }}
            >
              SORTARE: CELE MAI APROPIATE <span style={{ color: "#8E87A8" }}>▾</span>
            </div>
          </div>

          <div
            style={{
              marginTop: 24,
              paddingBottom: 24,
              borderBottom: "1px solid rgba(255,255,255,.07)",
              display: "flex",
              alignItems: "center",
              gap: 8,
              flexWrap: "wrap",
            }}
          >
            {CATEGORIES.map((c) => {
              const on = c === cat;
              const count =
                c === "Toate" ? base.length : base.filter((e) => e.cat === c).length;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    const nf = all.filter(
                      (e) =>
                        (c === "Toate" || e.cat === c) &&
                        (!avail || e.status !== "soldout"),
                    );
                    const m = inMonth(nf, month).length
                      ? month
                      : (MONTHS.find((x) => inMonth(nf, x).length) ?? month);
                    setCat(c);
                    setMonth(m);
                    setDay(
                      m === month && onDay(nf, new Date(2027, month, day)).length
                        ? day
                        : firstDayWithEvent(nf, m),
                    );
                  }}
                  className={MONO}
                  style={{
                    height: 40,
                    padding: "0 16px",
                    borderRadius: 999,
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    cursor: "pointer",
                    border: "none",
                    fontFamily: "inherit",
                    fontSize: 12,
                    letterSpacing: ".08em",
                    textTransform: "uppercase",
                    transition: "background .2s",
                    background: on ? "rgba(255,45,149,.14)" : "rgba(255,255,255,.03)",
                    color: on ? "#FF6DB4" : "#C9C3DB",
                    boxShadow: on
                      ? "inset 0 0 0 1px rgba(255,45,149,.55)"
                      : "inset 0 0 0 1px rgba(255,255,255,.1)",
                  }}
                >
                  {c}
                  <span style={{ opacity: 0.7 }}>{count}</span>
                </button>
              );
            })}
            <span style={{ width: 1, height: 24, background: "rgba(255,255,255,.12)", margin: "0 8px" }} />
            <div
              onClick={() => setAvail((v) => !v)}
              className={MONO}
              style={{
                marginLeft: "auto",
                display: "flex",
                alignItems: "center",
                gap: 12,
                cursor: "pointer",
                fontSize: 12,
                letterSpacing: ".08em",
                color: "#C9C3DB",
              }}
            >
              DOAR CU BILETE DISPONIBILE
              <div
                style={{
                  position: "relative",
                  width: 44,
                  height: 26,
                  borderRadius: 999,
                  transition: "background .2s",
                  background: avail ? PINK : "rgba(255,255,255,.14)",
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    top: 4,
                    width: 18,
                    height: 18,
                    borderRadius: "50%",
                    background: "#fff",
                    transition: "left .2s",
                    left: avail ? 22 : 4,
                  }}
                />
              </div>
            </div>
          </div>

          <div
            style={{
              marginTop: 28,
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill,minmax(min(100%,300px),1fr))",
              gap: 24,
            }}
          >
            {filtered.map((e) => (
              <div
                key={e.id}
                className="ev-card"
                style={{
                  borderRadius: 24,
                  background: "#110D1E",
                  boxShadow: "inset 0 0 0 1px rgba(255,255,255,.07)",
                  padding: 10,
                  display: "flex",
                  flexDirection: "column",
                  cursor: "pointer",
                  transition: "transform .25s, box-shadow .25s",
                }}
              >
                <div style={{ position: "relative", height: 230, borderRadius: 18, overflow: "hidden", background: e.bg }}>
                  <PosterCard e={e} />
                  <div
                    style={{
                      position: "absolute",
                      left: 14,
                      top: 14,
                      minWidth: 56,
                      padding: "7px 10px 6px",
                      boxSizing: "border-box",
                      borderRadius: 12,
                      background: "#F4F1FA",
                      color: "#0B0914",
                      textAlign: "center",
                    }}
                  >
                    <div className={MONO} style={{ fontSize: 10, fontWeight: 700, letterSpacing: ".12em" }}>
                      {e.mon}
                    </div>
                    <div style={{ marginTop: 2, fontSize: 20, fontWeight: 800, fontStretch: "112%", lineHeight: 1 }}>
                      {e.dayNum}
                    </div>
                  </div>
                  <div
                    className={MONO}
                    style={{
                      position: "absolute",
                      right: 14,
                      top: 14,
                      padding: "7px 11px",
                      borderRadius: 999,
                      background: "rgba(11,9,20,.66)",
                      boxShadow: "inset 0 0 0 1px rgba(255,255,255,.14)",
                      fontSize: 10.5,
                      fontWeight: 700,
                      letterSpacing: ".1em",
                      color: e.matchColor,
                    }}
                  >
                    {e.matchLabel}
                  </div>
                </div>
                <div style={{ padding: "16px 10px 10px", display: "flex", flexDirection: "column", gap: 12, flex: 1 }}>
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 800, fontStretch: "112%", lineHeight: 1.2 }}>
                      {e.name}
                    </div>
                    <div className={MONO} style={{ marginTop: 6, fontSize: 12, color: "#A9A3BE" }}>
                      {e.dateLabel} · {e.city}
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, minHeight: 24 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                      <Avatars list={e.av} />
                      <span style={{ fontSize: 12, color: "#C9C3DB", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {e.frLabel}
                      </span>
                    </div>
                    <span
                      className={MONO}
                      style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: ICE, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}
                    >
                      <span style={{ width: 5, height: 5, borderRadius: "50%", background: ICE }} />
                      {e.watchLabel}
                    </span>
                  </div>
                  <div className={MONO} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11, letterSpacing: ".08em", color: e.sColor }}>
                    <span
                      style={{
                        width: 7,
                        height: 7,
                        borderRadius: "50%",
                        flex: "none",
                        background: e.sDot,
                        color: e.sDot,
                        }}
                    />
                    {e.sLabel}
                  </div>
                  <div style={{ height: 4, borderRadius: 99, background: "rgba(255,255,255,.08)", overflow: "hidden" }}>
                    <div style={{ height: "100%", borderRadius: 99, width: e.barW, background: e.barBg }} />
                  </div>
                  <div style={{ marginTop: "auto", paddingTop: 4, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                    <div>
                      <div className={MONO} style={{ fontSize: 10, letterSpacing: ".14em", color: "#8E87A8" }}>
                        {e.priceLabel}
                      </div>
                      <div style={{ marginTop: 3, fontSize: 19, fontWeight: 800, fontStretch: "115%", lineHeight: 1 }}>
                        {e.priceVal}
                      </div>
                    </div>
                    <div
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: "50%",
                        display: "grid",
                        placeItems: "center",
                        fontSize: 18,
                        fontWeight: 700,
                        background: e.btnBg,
                        color: e.btnColor,
                        flex: "none",
                      }}
                    >
                      →
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ORGANIZATORI */}
        <section id="organizatori" className="ev-pad" style={{ paddingTop: 56 }}>
          <div
            className="ev-org"
            style={{
              position: "relative",
              overflow: "hidden",
              borderRadius: 32,
              padding: "clamp(24px,4vw,56px)",
              background:
                "radial-gradient(80% 120% at 100% 100%,rgba(255,45,149,.32),transparent 60%),radial-gradient(60% 80% at 0% 0%,rgba(110,76,255,.22),transparent 60%),#150F2C",
              boxShadow: "inset 0 0 0 1px rgba(255,255,255,.08)",
              display: "grid",
              gap: 48,
              alignItems: "end",
            }}
          >
            <div>
              <div className={MONO} style={{ fontSize: 12, letterSpacing: ".18em", textTransform: "uppercase", color: "#FF7AC0" }}>
                Pentru organizatori
              </div>
              <div
                className="ev-org-title"
                style={{ marginTop: 16, fontWeight: 800, fontStretch: "125%", lineHeight: 0.92, letterSpacing: "-.02em" }}
              >
                AI UN EVENIMENT?
                <br />
                VINDE-L PE <span style={{ color: PINK }}>EPS</span>.
              </div>
              <p style={{ margin: "20px 0 0", maxWidth: 640, fontSize: 16, lineHeight: 1.55, color: "#D6D1E6" }}>
                Același motor care ține on-sale-urile Beach, Please! și Nibiru:
                coadă corectă, prețuri pe trepte, plată în rate și revânzare la
                preț fix. Pentru orice organizator, de la 50 de locuri la 50.000.
              </p>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div
                style={{
                  position: "relative",
                  overflow: "hidden",
                  height: 64,
                  padding: "0 30px",
                  borderRadius: 999,
                  background: PINK,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 12,
                  fontSize: 16,
                  fontWeight: 800,
                  fontStretch: "115%",
                  letterSpacing: ".03em",
                  color: "#fff",
                  boxShadow:
                    "0 20px 50px -14px rgba(255,45,149,.75),inset 0 1px 0 rgba(255,255,255,.35)",
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                <Shine />
                <span style={{ position: "relative" }}>DESCHIDE CONT DE ORGANIZATOR</span>
                <span style={{ position: "relative", fontSize: 19 }}>→</span>
              </div>
              <Link
                href="/consola"
                className="nb-ghost"
                style={{
                  height: 64,
                  padding: "0 26px",
                  borderRadius: 999,
                  boxShadow: "inset 0 0 0 1px rgba(255,255,255,.22)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 15,
                  fontWeight: 800,
                  fontStretch: "115%",
                  letterSpacing: ".04em",
                  color: "#F4F1FA",
                  whiteSpace: "nowrap",
                }}
              >
                VEZI CUM FUNCȚIONEAZĂ
              </Link>
            </div>
          </div>
        </section>

        <footer
          className={`${MONO} ev-pad`}
          style={{
            padding: "48px 40px 56px",
            display: "flex",
            justifyContent: "space-between",
            gap: 16,
            flexWrap: "wrap",
            fontSize: 11,
            letterSpacing: ".14em",
            color: "#8E87A8",
          }}
        >
          <span>EPS · MOTORUL DIN SPATELE BEACH, PLEASE! ȘI NIBIRU</span>
          <span>DATE DE DEMONSTRAȚIE · © 2027</span>
        </footer>
      </div>
    </div>
  );
}
