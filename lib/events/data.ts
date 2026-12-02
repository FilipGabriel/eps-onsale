/**
 * Datele paginii de descoperire (EPS · toate evenimentele).
 *
 * Modul pur: nicio dependență de React. Tot ce e „live" (coadă, countdown-uri,
 * câți urmăresc) e derivat dintr-un singur parametru `t`, secundele de la
 * montare, ca randarea pe server și prima randare în browser să fie identice.
 *
 * Datele sunt fictive, în afară de numele Beach, Please! și Nibiru.
 */

export const PINK = "#FF2D95";
export const ICE = "#8FD3FF";
export const VIO = "#8B6CFF";
export const AMB = "#FFB547";

export const MON = [
  "ianuarie",
  "februarie",
  "martie",
  "aprilie",
  "mai",
  "iunie",
  "iulie",
  "august",
  "septembrie",
  "octombrie",
  "noiembrie",
  "decembrie",
];
export const MS = [
  "IAN",
  "FEB",
  "MAR",
  "APR",
  "MAI",
  "IUN",
  "IUL",
  "AUG",
  "SEP",
  "OCT",
  "NOI",
  "DEC",
];
export const WD = [
  "DUMINICĂ",
  "LUNI",
  "MARȚI",
  "MIERCURI",
  "JOI",
  "VINERI",
  "SÂMBĂTĂ",
];
export const WDS = ["DU", "LU", "MA", "MI", "JO", "VI", "SÂ"];
export const WD_LOWER = [
  "duminică",
  "luni",
  "marți",
  "miercuri",
  "joi",
  "vineri",
  "sâmbătă",
];

export const PATTERNS = [
  "repeating-radial-gradient(circle at 100% 0%, transparent 0 26px, rgba(255,255,255,.07) 26px 27px)",
  "repeating-linear-gradient(-28deg, rgba(255,255,255,.055) 0 2px, transparent 2px 16px)",
  "radial-gradient(rgba(255,255,255,.16) 1px, transparent 1.4px) 0 0/14px 14px",
  "linear-gradient(rgba(255,255,255,.06) 1px, transparent 1px) 0 0/22px 22px, linear-gradient(90deg, rgba(255,255,255,.06) 1px, transparent 1px) 0 0/22px 22px",
];

export function fmt(n: number): string {
  return String(Math.max(0, Math.round(n))).replace(
    /\B(?=(\d{3})+(?!\d))/g,
    ".",
  );
}

export function p2(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, "0");
}

/** Countdown: „3Z 04H 12M" peste o zi, altfel „04:12:33". */
export function countdown(seconds: number): string {
  const r = Math.max(0, seconds);
  const d = Math.floor(r / 86400);
  const hh = Math.floor((r % 86400) / 3600);
  const mm = Math.floor((r % 3600) / 60);
  const ss = Math.floor(r % 60);
  return d ? `${d}Z ${p2(hh)}H ${p2(mm)}M` : `${p2(hh)}:${p2(mm)}:${p2(ss)}`;
}

function dateOf(value: string): Date {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export type EventStatus = "live" | "drop" | "selling" | "low" | "soldout";

export interface EventSeed {
  id: string;
  name: string;
  short: string;
  poster: string;
  cat: string;
  city: string;
  venue: string;
  start: string;
  end?: string;
  time: string;
  price: number;
  hue: string;
  pat: number;
  status: EventStatus;
  sold?: number;
  dropIn?: number;
  dropNote?: string;
  /** match % */
  m: number;
  why?: string;
  /** id-urile prietenilor care merg */
  fr: string[];
  /** câți urmăresc */
  w: number;
  chill?: boolean;
  /** motivele recomandării, doar pentru cardul principal */
  rs?: string[];
  pkg?: string;
  pkgP?: number;
}

export const FRIENDS: Record<string, { n: string; c: string }> = {
  IM: { n: "Tu", c: "#F4F1FA" },
  MR: { n: "Mara", c: "#FF2D95" },
  VD: { n: "Vlad", c: "#8FD3FF" },
  AN: { n: "Andrei", c: "#8B6CFF" },
  IR: { n: "Irina", c: "#FFB547" },
  TD: { n: "Tudor", c: "#B9A6FF" },
  BC: { n: "Bianca", c: "#FF8CC6" },
};

export function friendsLabel(ids: string[]): string {
  const names = ids.map((id) => FRIENDS[id]?.n).filter(Boolean);
  if (!names.length) return "";
  if (names.length === 1) return `${names[0]} merge`;
  if (names.length === 2) return `${names[0]} și ${names[1]} merg`;
  if (names.length === 3)
    return `${names[0]}, ${names[1]} și ${names[2]} merg`;
  return `${names[0]}, ${names[1]} și încă ${names.length - 2} merg`;
}

export const EVENTS: EventSeed[] = [
  {
    id: "nibiru",
    name: "Promenada Nibiru 2027",
    short: "Nibiru",
    poster: "Promenada Nibiru",
    cat: "Festival",
    city: "Costinești",
    venue: "Plaja Nord",
    start: "2027-08-14",
    end: "2027-08-17",
    time: "16:00",
    price: 299,
    hue: PINK,
    pat: 0,
    status: "live",
    sold: 6,
    m: 89,
    why: "Ai deja 2 bilete",
    fr: ["MR", "VD", "AN", "IR", "TD"],
    w: 24600,
  },
  {
    id: "bp",
    name: "Beach, Please! 2027",
    short: "Beach, Please!",
    poster: "Beach, Please!",
    cat: "Festival",
    city: "Costinești",
    venue: "Plaja Costinești",
    start: "2027-07-08",
    end: "2027-07-11",
    time: "15:00",
    price: 349,
    hue: ICE,
    pat: 1,
    status: "drop",
    dropIn: 24129,
    dropNote: "Faza 1 · 349 lei",
    m: 91,
    why: "Ai fost în 2025 și 2026",
    fr: ["MR", "VD", "AN", "TD"],
    w: 18400,
  },
  {
    id: "kosma",
    name: "Kosma — Arenele Romane",
    short: "Kosma",
    poster: "Kosma",
    cat: "Concert",
    city: "București",
    venue: "Arenele Romane",
    start: "2027-07-03",
    time: "20:00",
    price: 149,
    hue: VIO,
    pat: 2,
    status: "selling",
    sold: 72,
    m: 88,
    why: "Seamănă cu Albatros Sistem, pe care îl asculți des",
    fr: ["AN", "BC"],
    w: 2100,
  },
  {
    id: "kosma2",
    name: "Kosma — a doua seară",
    short: "Kosma #2",
    poster: "Kosma II",
    cat: "Concert",
    city: "București",
    venue: "Arenele Romane",
    start: "2027-07-04",
    time: "20:00",
    price: 149,
    hue: VIO,
    pat: 3,
    status: "drop",
    dropIn: 94473,
    dropNote: "Dată suplimentară",
    m: 88,
    why: "Dată nouă pentru un artist din topul tău",
    fr: ["AN", "BC"],
    w: 3100,
  },
  {
    id: "impro",
    name: "Impro de vineri",
    short: "Impro",
    poster: "Impro de vineri",
    cat: "Stand-up",
    city: "București",
    venue: "Sala Mică",
    start: "2027-07-09",
    time: "20:00",
    price: 55,
    hue: ICE,
    pat: 3,
    status: "selling",
    sold: 67,
    m: 61,
    fr: ["AN"],
    w: 220,
  },
  {
    id: "vanta",
    name: "Vanta Black: Noapte lungă",
    short: "Vanta Black",
    poster: "Vanta Black",
    cat: "Club",
    city: "București",
    venue: "Hala 4",
    start: "2027-07-10",
    time: "23:00",
    price: 89,
    hue: PINK,
    pat: 3,
    status: "selling",
    sold: 41,
    m: 71,
    fr: ["TD"],
    w: 930,
  },
  {
    id: "hamlet",
    name: "Hamlet în aer liber",
    short: "Hamlet",
    poster: "Hamlet",
    cat: "Teatru",
    city: "Sibiu",
    venue: "Piața Mare",
    start: "2027-07-10",
    time: "21:30",
    price: 60,
    hue: AMB,
    pat: 1,
    status: "selling",
    sold: 55,
    m: 52,
    fr: ["IR"],
    w: 350,
    chill: true,
  },
  {
    id: "dunare",
    name: "Ana Dunăre — Apus în Deltă",
    short: "Ana Dunăre",
    poster: "Ana Dunăre",
    cat: "Concert",
    city: "Sfântu Gheorghe",
    venue: "Plaja Sf. Gheorghe",
    start: "2027-07-14",
    time: "19:30",
    price: 139,
    hue: AMB,
    pat: 0,
    status: "low",
    sold: 93,
    m: 93,
    why: "E în top 5 artiști ai tăi în 2026",
    fr: ["MR"],
    w: 860,
    chill: true,
  },
  {
    id: "sora",
    name: "Sora Noapte — acustic",
    short: "Sora Noapte",
    poster: "Sora Noapte",
    cat: "Concert",
    city: "Cluj-Napoca",
    venue: "Grădina Botanică",
    start: "2027-07-16",
    time: "20:30",
    price: 89,
    hue: ICE,
    pat: 0,
    status: "low",
    sold: 88,
    m: 96,
    why: "Ai ascultat-o de 212 ori în 2026",
    fr: ["MR", "VD", "IR"],
    w: 1240,
    chill: true,
    rs: [
      "Ai ascultat Sora Noapte de 212 ori în 2026 — e artistul tău #1",
      "Mara, Vlad și Irina au deja bilete",
      "Vineri seara ai liber în calendar",
    ],
    pkg: "Bilet + tren IR + o noapte în Cluj",
    pkgP: 389,
  },
  {
    id: "hiperion",
    name: "Hiperion în Piața Sfatului",
    short: "Hiperion",
    poster: "Hiperion",
    cat: "Concert",
    city: "Brașov",
    venue: "Piața Sfatului",
    start: "2027-07-18",
    time: "21:00",
    price: 0,
    hue: ICE,
    pat: 1,
    status: "selling",
    sold: 81,
    m: 84,
    why: "Gratuit, în stilul artiștilor tăi preferați",
    fr: ["IR"],
    w: 640,
    chill: true,
  },
  {
    id: "radu",
    name: "Radu Mătase: Material nou",
    short: "Radu Mătase",
    poster: "Radu Mătase",
    cat: "Stand-up",
    city: "Timișoara",
    venue: "Sala Capitol",
    start: "2027-07-22",
    time: "20:00",
    price: 79,
    hue: AMB,
    pat: 2,
    status: "soldout",
    sold: 100,
    m: 58,
    fr: [],
    w: 1180,
  },
  {
    id: "box",
    name: "Gala de box Litoral",
    short: "Gala de box",
    poster: "Gala de box",
    cat: "Sport",
    city: "Constanța",
    venue: "Sala Sporturilor",
    start: "2027-07-31",
    time: "19:00",
    price: 99,
    hue: PINK,
    pat: 1,
    status: "selling",
    sold: 34,
    m: 33,
    fr: [],
    w: 300,
  },
  {
    id: "albatros",
    name: "Albatros Sistem",
    short: "Albatros",
    poster: "Albatros Sistem",
    cat: "Concert",
    city: "Iași",
    venue: "Palas Open Air",
    start: "2027-06-26",
    time: "21:00",
    price: 129,
    hue: VIO,
    pat: 3,
    status: "selling",
    sold: 63,
    m: 86,
    why: "L-ai adăugat în 3 playlisturi luna asta",
    fr: ["VD"],
    w: 780,
  },
  {
    id: "rugby",
    name: "Finala Cupei la rugby",
    short: "Finala Cupei",
    poster: "Finala Cupei",
    cat: "Sport",
    city: "București",
    venue: "Arcul de Triumf",
    start: "2027-06-19",
    time: "18:00",
    price: 45,
    hue: AMB,
    pat: 3,
    status: "selling",
    sold: 29,
    m: 29,
    fr: ["TD"],
    w: 510,
  },
  {
    id: "meridian",
    name: "DJ Meridian — Sunrise",
    short: "DJ Meridian",
    poster: "Meridian",
    cat: "Club",
    city: "Vama Veche",
    venue: "Plaja Vama",
    start: "2027-08-02",
    time: "05:00",
    price: 69,
    hue: ICE,
    pat: 0,
    status: "selling",
    sold: 48,
    m: 74,
    fr: ["BC"],
    w: 410,
  },
  {
    id: "livada",
    name: "Livada de vișini",
    short: "Livada",
    poster: "Livada de vișini",
    cat: "Teatru",
    city: "Iași",
    venue: "Teatrul Național",
    start: "2027-08-21",
    time: "19:00",
    price: 70,
    hue: VIO,
    pat: 2,
    status: "selling",
    sold: 46,
    m: 47,
    fr: [],
    w: 190,
    chill: true,
  },
  {
    id: "fluor",
    name: "Fluorescent — Turneu 2027",
    short: "Fluorescent",
    poster: "Fluorescent",
    cat: "Concert",
    city: "București",
    venue: "Arenele Romane",
    start: "2027-09-06",
    time: "20:00",
    price: 169,
    hue: PINK,
    pat: 2,
    status: "drop",
    dropIn: 416400,
    dropNote: "Pre-sale · 169 lei",
    m: 82,
    why: "Ai salvat 14 piese de-ale lor",
    fr: ["MR", "BC"],
    w: 5200,
  },
  {
    id: "jazz",
    name: "Jazz pe Someș",
    short: "Jazz pe Someș",
    poster: "Jazz pe Someș",
    cat: "Festival",
    city: "Cluj-Napoca",
    venue: "Parcul Central",
    start: "2027-09-03",
    end: "2027-09-05",
    time: "18:00",
    price: 189,
    hue: VIO,
    pat: 1,
    status: "selling",
    sold: 22,
    m: 68,
    why: "Jazz în aer liber, ca la ce te-ai dus în 2026",
    fr: [],
    w: 290,
    chill: true,
  },
];

export const CATEGORIES = [
  "Toate",
  "Festival",
  "Concert",
  "Club",
  "Stand-up",
  "Teatru",
  "Sport",
];

/** lat, lon, dx, dy pentru eticheta de pe hartă */
export const GEO: Record<string, [number, number, number, number]> = {
  "Costinești": [43.95, 28.63, 72, 16],
  "Constanța": [44.18, 28.65, 72, 4],
  "Vama Veche": [43.75, 28.58, 72, 30],
  "Sfântu Gheorghe": [44.9, 29.59, 22, 0],
  "București": [44.43, 26.1, 20, 0],
  Sibiu: [45.79, 24.15, -16, 0],
  "Cluj-Napoca": [46.77, 23.6, 16, 0],
  "Brașov": [45.65, 25.61, 16, 0],
  "Timișoara": [45.75, 21.23, 16, 0],
  "Iași": [47.16, 27.59, 16, 0],
};

const COAST = [
  "Costinești",
  "Constanța",
  "Vama Veche",
  "Sfântu Gheorghe",
];

export interface DerivedEvent extends EventSeed {
  s: Date;
  en: Date;
  multi: boolean;
  mon: string;
  dayNum: string;
  dateLabel: string;
  bg: string;
  pattern: string;
  orb: string;
  pSize: string;
  pColor: string;
  priceLabel: string;
  priceVal: string;
  catU: string;
  matchLabel: string;
  matchColor: string;
  av: { i: string; c: string; ml: string }[];
  frLabel: string;
  wl: number;
  watchLabel: string;
  sLabel: string;
  sShort: string;
  sColor: string;
  sDot: string;
  sPulse: boolean;
  barW: string;
  barBg: string;
  btnBg: string;
  btnColor: string;
}

export function queueAt(t: number): number {
  return 16055 - Math.floor(37 * (t % 180));
}

function statusOf(e: EventSeed, t: number) {
  const sold = e.sold ?? 0;
  const base = {
    sDot: e.hue,
    sPulse: false,
    btnBg: "rgba(255,255,255,.08)",
    btnColor: "#F4F1FA",
  };
  if (e.status === "live")
    return {
      ...base,
      sLabel: `ON-SALE LIVE · ${fmt(queueAt(t))} ÎN COADĂ`,
      sShort: "ON-SALE LIVE",
      sColor: "#FF6DB4",
      sDot: PINK,
      sPulse: true,
      barW: `${Math.max(sold, 3)}%`,
      barBg: `linear-gradient(90deg,${PINK},#FF8CC6)`,
      btnBg: PINK,
      btnColor: "#fff",
    };
  if (e.status === "drop") {
    const c = countdown((e.dropIn ?? 0) - t);
    return {
      ...base,
      sLabel: `DROP ÎN ${c}`,
      sShort: `DROP ÎN ${c}`,
      sColor: ICE,
      sDot: ICE,
      sPulse: true,
      barW: "0%",
      barBg: "transparent",
      btnBg: "rgba(143,211,255,.14)",
      btnColor: ICE,
    };
  }
  if (e.status === "low")
    return {
      ...base,
      sLabel: `ULTIMELE ${100 - sold}% · PREȚUL URCĂ`,
      sShort: `ULTIMELE ${100 - sold}%`,
      sColor: AMB,
      sDot: AMB,
      barW: `${sold}%`,
      barBg: `linear-gradient(90deg,${AMB},#FFD08A)`,
    };
  if (e.status === "soldout")
    return {
      ...base,
      sLabel: "SOLD OUT · REVÂNZARE LA PREȚ FIX",
      sShort: "REVÂNZARE",
      sColor: "#C9C3DB",
      sDot: ICE,
      barW: "100%",
      barBg: "rgba(255,255,255,.22)",
    };
  return {
    ...base,
    sLabel: `${sold}% VÂNDUT`,
    sShort: `${sold}% VÂNDUT`,
    sColor: "#C9C3DB",
    barW: `${sold}%`,
    barBg: `linear-gradient(90deg,${e.hue},${e.hue}88)`,
  };
}

/** Toate evenimentele, derivate pentru momentul `t`, sortate după dată. */
export function buildEvents(t: number): DerivedEvent[] {
  return EVENTS.map((e, i) => {
    const s = dateOf(e.start);
    const en = dateOf(e.end ?? e.start);
    const multi = !!e.end;
    const wl = Math.round(e.w * (1 + 0.05 * Math.sin(t / 2.5 + i)));
    const longest = Math.max(...e.poster.split(" ").map((w) => w.length));
    return {
      ...e,
      ...statusOf(e, t),
      s,
      en,
      multi,
      mon: MS[s.getMonth()],
      dayNum: multi ? `${s.getDate()}–${en.getDate()}` : String(s.getDate()),
      dateLabel: multi
        ? `${s.getDate()}–${en.getDate()} ${MS[s.getMonth()]}`
        : `${WDS[s.getDay()]} ${s.getDate()} ${MS[s.getMonth()]} · ${e.time}`,
      bg: `radial-gradient(90% 80% at 85% 10%, ${e.hue}55, transparent 60%), linear-gradient(160deg, #241A55, #0D0A1C)`,
      pattern: PATTERNS[e.pat],
      orb: `radial-gradient(circle at 35% 30%, ${e.hue}dd, ${e.hue}44 48%, transparent 70%)`,
      pSize: `${Math.min(54, Math.floor(262 / (longest * 0.8)))}px`,
      pColor: i % 3 === 1 ? e.hue : "#F4F1FA",
      priceLabel:
        e.status === "soldout" ? "REVÂNZARE" : e.price ? "DE LA" : "CU REZERVARE",
      priceVal: e.price ? `${e.price} LEI` : "GRATUIT",
      catU: e.cat.toUpperCase(),
      matchLabel: `${e.m}% MATCH`,
      matchColor: e.m >= 85 ? "#FF6DB4" : e.m >= 65 ? "#F4F1FA" : "#A9A3BE",
      av: (e.fr || []).slice(0, 3).map((id, k) => ({
        i: id,
        c: FRIENDS[id].c,
        ml: k ? "-8px" : "0",
      })),
      frLabel: friendsLabel(e.fr || []),
      wl,
      watchLabel: `${fmt(wl)} urmăresc`,
    } as DerivedEvent;
  }).sort((a, b) => a.s.getTime() - b.s.getTime());
}

export function onDay(list: DerivedEvent[], d: Date): DerivedEvent[] {
  return list.filter((e) => e.s <= d && d <= e.en);
}

export function inMonth(list: DerivedEvent[], m: number): DerivedEvent[] {
  return list.filter((e) => e.s.getMonth() <= m && m <= e.en.getMonth());
}

export function firstDayWithEvent(list: DerivedEvent[], m: number): number {
  const x = inMonth(list, m)[0];
  return x ? (x.s.getMonth() === m ? x.s.getDate() : 1) : 1;
}

export function pluralEvents(n: number): string {
  if (n === 0) return "NICIUN EVENIMENT";
  if (n === 1) return "1 EVENIMENT";
  return n < 20 ? `${n} EVENIMENTE` : `${n} DE EVENIMENTE`;
}

export function longDate(e: DerivedEvent): string {
  return `${WD_LOWER[e.s.getDay()]}, ${e.s.getDate()} ${MON[e.s.getMonth()]}`;
}

/* ------------------------------------------------------------------ */
/* Căutarea „cu AI", simulată                                          */
/* ------------------------------------------------------------------ */

export const SUGGESTIONS = [
  "ceva chill în Cluj vineri, sub 100 lei",
  "festival la mare cu gașca în iulie",
  "petrecere în București weekendul ăsta",
  "stand-up sub 80 lei",
];

function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

function covers(e: DerivedEvent, days: number[]): boolean {
  for (const d = new Date(e.s); d <= e.en; d.setDate(d.getDate() + 1)) {
    if (days.includes(d.getDay())) return true;
  }
  return false;
}

export interface AiResult extends DerivedEvent {
  tag: string;
  tagColor: string;
}

export interface AiAnswer {
  intents: { k: string; v: string }[];
  text: string;
  results: AiResult[];
}

/**
 * Parser de intenție scris de mână: scoate din text liber orașul, ziua, luna,
 * bugetul, vibe-ul, categoria și dacă vii cu prietenii. În producție, locul lui
 * îl ia un LLM care întoarce exact același JSON de criterii.
 */
export function askAi(
  query: string,
  all: DerivedEvent[],
  feed: DerivedEvent[],
): AiAnswer {
  const n = norm(query);
  const criteria: {
    k: string;
    v: string;
    fail: string;
    test: (e: DerivedEvent) => boolean;
  }[] = [];
  const add = (
    k: string,
    v: string,
    fail: string,
    test: (e: DerivedEvent) => boolean,
  ) => criteria.push({ k, v, fail, test });

  const CITY: [string, string][] = [
    ["cluj", "Cluj-Napoca"],
    ["bucuresti", "București"],
    ["iasi", "Iași"],
    ["sibiu", "Sibiu"],
    ["brasov", "Brașov"],
    ["timisoara", "Timișoara"],
    ["constanta", "Constanța"],
    ["costinesti", "Costinești"],
    ["vama", "Vama Veche"],
    ["delta", "Sfântu Gheorghe"],
  ];
  const city = CITY.find(([k]) => n.includes(k));
  if (city) add("ORAȘ", city[1], "alt oraș", (e) => e.city === city[1]);
  else if (/\b(mare|litoral|plaja)\b/.test(n))
    add("UNDE", "litoral", "nu e la mare", (e) => COAST.includes(e.city));

  const WDN: [string, number, string][] = [
    ["duminica", 0, "duminică"],
    ["luni", 1, "luni"],
    ["marti", 2, "marți"],
    ["miercuri", 3, "miercuri"],
    ["joi", 4, "joi"],
    ["vineri", 5, "vineri"],
    ["sambata", 6, "sâmbătă"],
  ];
  const wd = WDN.find(([k]) => n.includes(k));
  if (n.includes("weekend"))
    add("CÂND", "weekend", "nu e în weekend", (e) => covers(e, [5, 6, 0]));
  else if (wd) add("CÂND", wd[2], "altă zi", (e) => covers(e, [wd[1]]));

  const mo = MON.findIndex((m, k) => k !== 4 && n.includes(norm(m)));
  if (mo >= 0)
    add(
      "LUNA",
      MON[mo],
      "altă lună",
      (e) => e.s.getMonth() <= mo && mo <= e.en.getMonth(),
    );

  const budget = n.match(/sub\s*(\d+)/);
  if (budget) {
    const v = Number(budget[1]);
    add("BUGET", `sub ${v} lei`, "peste buget", (e) => e.price <= v);
  }

  if (/(chill|linistit|relax|acustic|calm)/.test(n))
    add("VIBE", "chill · acustic, jazz, teatru", "alt vibe", (e) => !!e.chill);

  const CAT: [RegExp, string][] = [
    [/festival/, "Festival"],
    [/(stand-?up|comedie|\bras\b)/, "Stand-up"],
    [/(teatru|piesa)/, "Teatru"],
    [/(sport|meci|box|rugby)/, "Sport"],
    [/(petrecere|party|club|dans)/, "Club"],
    [/concert/, "Concert"],
  ];
  const cg = CAT.find(([r]) => r.test(n));
  if (cg) add("TIP", cg[1].toLowerCase(), "altă categorie", (e) => e.cat === cg[1]);

  const social = /(gasca|prieteni|amici)/.test(n);
  const intents = criteria.map((c) => ({ k: c.k, v: c.v }));
  if (social) intents.push({ k: "CU", v: "gașca ta" });

  const rank = (a: DerivedEvent, b: DerivedEvent) =>
    social
      ? (b.fr || []).length - (a.fr || []).length || b.m - a.m
      : b.m - a.m;

  const exact = all.filter((e) => criteria.every((c) => c.test(e))).sort(rank);
  const near = criteria.length
    ? all.filter((e) => criteria.filter((c) => !c.test(e)).length === 1).sort(rank)
    : [];

  let results: AiResult[] = [
    ...exact.map((e) => ({
      ...e,
      tag: "POTRIVIRE EXACTĂ",
      tagColor: ICE,
    })),
    ...near.map((e) => ({
      ...e,
      tag: `APROAPE · ${criteria.find((c) => !c.test(e))!.fail.toUpperCase()}`,
      tagColor: AMB,
    })),
  ]
    .slice(0, 4)
    .map((e) => ({
      ...e,
      why:
        social && (e.fr || []).length
          ? friendsLabel(e.fr)
          : e.why || friendsLabel(e.fr || []) || `${e.m}% match cu ce asculți`,
    }));

  const nearShown = results.length - Math.min(exact.length, 4);
  let text: string;

  if (!criteria.length) {
    text =
      "N-am prins detalii concrete. Spune-mi un oraș, o zi, un buget sau ce vibe vrei. Până atunci, iată ce ți se potrivește cel mai bine.";
    results = feed.slice(0, 4).map((e) => ({
      ...e,
      tag: e.matchLabel,
      tagColor: "#FF6DB4",
      why: e.why || "",
    }));
  } else if (exact.length) {
    const b = exact[0];
    text =
      `Am găsit ${exact.length === 1 ? "o potrivire exactă" : `${exact.length} potriviri exacte`}. ` +
      `Cea mai bună: ${b.name}, ${longDate(b)}, ${b.priceVal.toLowerCase()}` +
      `${b.m >= 80 ? ` — și e ${b.m}% match cu ce asculți` : ""}.` +
      `${social && (b.fr || []).length ? ` ${friendsLabel(b.fr)} deja.` : ""}` +
      `${nearShown > 0 ? ` Mai jos, ${nearShown === 1 ? "o variantă" : `${nearShown} variante`} aproape.` : ""}`;
  } else if (results.length) {
    text = `Nimic care să bifeze tot. Iată ${
      results.length === 1
        ? "cea mai apropiată variantă"
        : `cele mai apropiate ${results.length} variante`
    } — îți spun la fiecare ce nu se potrivește.`;
  } else {
    text = "Nimic în calendar care să se apropie. Încearcă alt oraș sau altă lună.";
  }

  return { intents, text, results };
}

/* ------------------------------------------------------------------ */
/* Harta live                                                          */
/* ------------------------------------------------------------------ */

export function buildMapData(all: DerivedEvent[]): string {
  const cities: Record<
    string,
    {
      city: string;
      label: string;
      lat: number;
      lon: number;
      dx: number;
      dy: number;
      w: number;
      ev: { n: string; s: string; h: string; w: number }[];
    }
  > = {};
  for (const e of all) {
    const g = GEO[e.city];
    if (!g) continue;
    const c =
      cities[e.city] ??
      (cities[e.city] = {
        city: e.city,
        label: e.city === "Sfântu Gheorghe" ? "Sf. Gheorghe" : e.city,
        lat: g[0],
        lon: g[1],
        dx: g[2],
        dy: g[3],
        w: 0,
        ev: [],
      });
    c.w += e.w;
    c.ev.push({ n: e.short, s: e.status, h: e.hue, w: e.w });
  }
  return JSON.stringify(
    Object.values(cities).map((c) => {
      const ev = c.ev.slice().sort((a, b) => b.w - a.w);
      return {
        ...c,
        ev,
        color: ev.some((x) => x.s === "live")
          ? PINK
          : ev.some((x) => x.s === "drop")
            ? ICE
            : ev[0].h,
        live: ev.some((x) => x.s === "live"),
      };
    }),
  );
}

/* ------------------------------------------------------------------ */
/* Mergi cu gașca                                                      */
/* ------------------------------------------------------------------ */

export const TICKET_OPTIONS = [
  { l: "Acces General", s: "4 zile", p: 349 },
  { l: "VIP", s: "4 zile · zonă separată", p: 699 },
];

export const TRANSPORT_OPTIONS = [
  { l: "Tren IR", s: "București Nord · 3h40", p: 79 },
  { l: "Autocar", s: "Piața Unirii · 4h10", p: 65 },
  { l: "Carpool cu Vlad", s: "2 locuri libere · 3h20", p: 45 },
  { l: "Fără transport", s: "ajung singur", p: 0 },
];

export const STAY_OPTIONS = [
  { l: "Camping festival", s: "loc de cort", p: 160 },
  { l: "Glamping", s: "cort montat, saltea", p: 340 },
  { l: "Pensiune", s: "cameră de 2 · 5 min", p: 520 },
  { l: "Fără cazare", s: "am unde sta", p: 0 },
];

export const CREW: [string, string, "paid" | "paying" | "invited"][] = [
  ["IM", "Tu", "paid"],
  ["MR", "Mara", "paid"],
  ["VD", "Vlad", "paying"],
  ["AN", "Andrei", "invited"],
];
