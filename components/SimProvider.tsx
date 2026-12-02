"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { track } from "@vercel/analytics";
import { queueLength } from "@/lib/engine/queue";
import { useSimulation, type Simulation } from "@/lib/useSimulation";

export type FanStage =
  | "idle"
  | "queue"
  | "checkout"
  | "ticket"
  | "resale"
  | "expired";

export interface Category {
  id: string;
  label: string;
  price: number;
  note: string;
}

export const CATEGORIES: Category[] = [
  {
    id: "general",
    label: "Acces general",
    price: 299,
    note: "4 zile · acces în toate zonele deschise",
  },
  {
    id: "promenada",
    label: "Promenada+",
    price: 549,
    note: "intrare rapidă · zonă ridicată la mainstage",
  },
  {
    id: "prime",
    label: "Nibiru Prime",
    price: 899,
    note: "camping premium · bar dedicat · transfer",
  },
];

interface FanState {
  stage: FanStage;
  token: string | null;
  startPosition: number;
  /** null cat timp fanul inca nu a fost asezat in coada motorului. */
  admittedAtIssue: number | null;
  /** Momentul (timp de eveniment) de la care fanul poate fi asezat. */
  insertAt: number;
  admittedAt: number | null;
  category: Category;
  quantity: number;
  installments: boolean;
  orderId: string | null;
  idempotencyKey: string | null;
  duplicateBlocked: number;
  paidAt: number | null;
  payLog: string[];
}

const INITIAL: FanState = {
  stage: "idle",
  token: null,
  startPosition: 0,
  admittedAtIssue: null,
  insertAt: 0,
  admittedAt: null,
  category: CATEGORIES[0],
  quantity: 2,
  installments: false,
  orderId: null,
  idempotencyKey: null,
  duplicateBlocked: 0,
  paidAt: null,
  payLog: [],
};

export interface FanApi {
  sim: Simulation;
  fan: FanState;
  /** Câți sunt în fața ta chiar acum. null dacă n-ai luat încă loc. */
  position: number | null;
  holdLeft: number | null;
  joinQueue(category: Category): Promise<void>;
  setQuantity(quantity: number): void;
  setInstallments(value: boolean): void;
  pay(): Promise<void>;
  restart(): void;
}

const SimContext = createContext<FanApi | null>(null);

function newKey(): string {
  const maybe = globalThis.crypto as { randomUUID?: () => string } | undefined;
  return maybe?.randomUUID?.() ?? `key-${Date.now().toString(36)}`;
}

export function SimProvider({ children }: { children: React.ReactNode }) {
  const sim = useSimulation();
  const [fan, setFan] = useState<FanState>(INITIAL);
  const [hydrated, setHydrated] = useState(false);
  const { state, config } = sim;
  const { setSpeed, start } = sim;

  // Refresh-ul nu te scoate din coada: etapa si pozitia se tin in
  // sessionStorage. Motorul reporneste de la t=0 la reincarcare, deci
  // reperul de admisi se reaseaza, dar locul ramane al tau.
  const hydratedOnce = useRef(false);
  useEffect(() => {
    // Lacat: citirea se face o singura data pe viata paginii. Fara el, o
    // reluare a efectului ar suprascrie etapa curenta cu cea salvata.
    if (hydratedOnce.current) return;
    hydratedOnce.current = true;
    try {
      const raw = sessionStorage.getItem("eps-fan");
      if (raw) {
        const saved = JSON.parse(raw) as FanState;
        setFan({
          ...saved,
          admittedAtIssue: null,
          insertAt: 0,
          admittedAt: saved.admittedAt === null ? null : 0,
        });
        if (saved.stage === "queue") start();
      }
    } catch {
      // storage indisponibil sau corupt: pornim de la zero, fara sa stergem
      // etapa din memorie.
    }
    setHydrated(true);
  }, [start]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      sessionStorage.setItem("eps-fan", JSON.stringify(fan));
    } catch {
      // sessionStorage indisponibil: fluxul merge mai departe fara persistenta.
    }
  }, [fan, hydrated]);

  const position =
    fan.token === null || fan.admittedAtIssue === null
      ? null
      : Math.max(
          0,
          fan.startPosition - (state.admittedTotal - fan.admittedAtIssue),
        );

  const holdLeft =
    fan.admittedAt === null
      ? null
      : Math.max(0, config.holdSeconds - (state.t - fan.admittedAt));

  // Așezarea în coadă. Fanul nu primește un număr inventat: se uită în coada
  // motorului și intră la capătul ei, pe poziția care există în acel moment.
  // Reperul de admiși se latch-uiește odată cu poziția, ca scăderea să fie
  // exact ritmul admisiei, nu o animație paralelă.
  useEffect(() => {
    if (fan.stage !== "queue" || fan.admittedAtIssue !== null) return;
    if (state.t < fan.insertAt || state.t > fan.insertAt + 90) return;
    const queued = queueLength(state.queue);
    if (queued < 1) return;
    // Plafon de demo: alegem viteza astfel încât drumul până la zero să intre
    // sub 18 secunde de ceas, la ritmul de admisie configurat.
    const simSeconds = queued / Math.max(1, config.capacity);
    // O zecimala, ca sa nimerim fereastra de demo si cu cozi mici:
    // viteza intreaga ar sari de la 22s (1x) la 11s (2x).
    setSpeed(
      Math.min(60, Math.max(1, Math.round((simSeconds / 17) * 10) / 10)),
    );
    setFan((prev) =>
      prev.admittedAtIssue === null
        ? {
            ...prev,
            startPosition: queued,
            admittedAtIssue: state.admittedTotal,
          }
        : prev,
    );
  }, [
    config.capacity,
    fan.admittedAtIssue,
    fan.insertAt,
    fan.stage,
    setSpeed,
    state.admittedTotal,
    state.queue,
    state.t,
  ]);

  // Admisia: când poziția ajunge la zero intri la checkout. Dacă între timp
  // stocul s-a terminat, nu primești eroare, ci lista de revânzare.
  useEffect(() => {
    if (fan.stage !== "queue" || position === null || position > 0) return;
    // Din clipa admisiei, ceasul fanului e ceasul real: TTL-ul de 8 minute
    // trebuie sa fie 8 minute de checkout, nu 30 de secunde la 15x.
    const enough = state.stockRemaining >= fan.quantity;
    if (enough) setSpeed(1);
    track(enough ? "admis_la_checkout" : "stoc_epuizat_revanzare", {
      pozitie_initiala: fan.startPosition,
      categorie: fan.category.id,
    });
    setFan((prev) => {
      if (prev.stage !== "queue") return prev;
      const enough = state.stockRemaining >= prev.quantity;
      return {
        ...prev,
        stage: enough ? "checkout" : "resale",
        admittedAt: enough ? state.t : null,
        idempotencyKey: enough ? newKey() : null,
      };
    });
  }, [fan.quantity, fan.stage, position, setSpeed, state.stockRemaining, state.t]);

  useEffect(() => {
    if (fan.stage === "checkout" && holdLeft === 0) {
      setFan((prev) =>
        prev.stage === "checkout" ? { ...prev, stage: "expired" } : prev,
      );
    }
  }, [fan.stage, holdLeft]);

  const joinQueue = useCallback(
    async (category: Category) => {
      // Dacă motorul nu rulează, sau dacă valul s-a scurs deja și coada e
      // subțire, on-sale-ul se deschide din nou: altfel fanul ar intra într-o
      // sală goală și ar primi poziția 1.
      const thinQueue = queueLength(state.queue) < config.capacity * 10;
      const freshWave = !sim.running || thinQueue;
      const response = await fetch("/api/queue/token", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          eventId: "nibiru-2027",
          position: Math.max(1, queueLength(state.queue)),
        }),
      });
      const data = (await response.json()) as { token: string };
      track("intra_in_coada", {
        categorie: category.id,
        pret: category.price,
        val_nou: freshWave,
      });
      setFan({
        ...INITIAL,
        category,
        stage: "queue",
        token: data.token,
        startPosition: 0,
        admittedAtIssue: null,
        // Pe un val proaspăt lăsăm coada să se adune câteva secunde de
        // eveniment, ca poziția să fie una reală, nu primele sosiri.
        insertAt: freshWave ? 10 : 0,
      });
      if (freshWave) {
        sim.reset();
        setSpeed(60);
      }
      sim.start();
    },
    [config.capacity, setSpeed, sim, state.queue],
  );

  const setQuantity = useCallback((quantity: number) => {
    setFan((prev) => ({ ...prev, quantity }));
  }, []);

  const setInstallments = useCallback((value: boolean) => {
    setFan((prev) => ({ ...prev, installments: value }));
  }, []);

  const pay = useCallback(async () => {
    const key = fan.idempotencyKey ?? newKey();
    const reserve = await fetch("/api/inventory/reserve", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "Idempotency-Key": key,
      },
      body: JSON.stringify({ eventId: "nibiru-2027", tickets: fan.quantity }),
    });
    const data = (await reserve.json()) as {
      reservationId?: string;
      deduplicated?: boolean;
      available?: number;
      reason?: string;
    };

    if (!reserve.ok || !data.reservationId) {
      setFan((prev) => ({
        ...prev,
        payLog: [
          `${reserve.status} POST /api/inventory/reserve · ${data.reason ?? "eroare"}`,
          ...prev.payLog,
        ].slice(0, 6),
      }));
      return;
    }

    if (data.deduplicated) {
      track("dublura_oprita", { bilete: fan.quantity });
      setFan((prev) => ({
        ...prev,
        duplicateBlocked: prev.duplicateBlocked + 1,
        payLog: [
          `200 POST /api/inventory/reserve · aceeași Idempotency-Key → aceeași comandă ${data.reservationId}, stocul nu a scăzut a doua oară (disponibil ${data.available})`,
          ...prev.payLog,
        ].slice(0, 6),
      }));
      return;
    }

    const paymentId = `pay_${key.slice(0, 8)}`;
    const hook = await fetch("/api/payments/webhook", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        paymentId,
        reservationId: data.reservationId,
        verdict: "authorized",
      }),
    });
    const verdict = (await hook.json()) as { state: string; detail: string };
    track("plata_confirmata", {
      bilete: fan.quantity,
      total: fan.category.price * fan.quantity,
      rate: fan.installments,
      categorie: fan.category.id,
    });

    setFan((prev) => ({
      ...prev,
      stage: "ticket",
      orderId: data.reservationId ?? null,
      idempotencyKey: key,
      paidAt: state.t,
      payLog: [
        `200 POST /api/payments/webhook · ${verdict.state} · ${verdict.detail}`,
        `200 POST /api/inventory/reserve · comandă nouă ${data.reservationId} (disponibil ${data.available})`,
        ...prev.payLog,
      ].slice(0, 6),
    }));
  }, [fan.idempotencyKey, fan.quantity, state.t]);

  const restart = useCallback(() => {
    setFan(INITIAL);
    try {
      sessionStorage.removeItem("eps-fan");
    } catch {
      // nimic de curatat
    }
  }, []);

  const value = useMemo<FanApi>(
    () => ({
      sim,
      fan,
      position,
      holdLeft,
      joinQueue,
      setQuantity,
      setInstallments,
      pay,
      restart,
    }),
    [
      sim,
      fan,
      position,
      holdLeft,
      joinQueue,
      setQuantity,
      setInstallments,
      pay,
      restart,
    ],
  );

  return <SimContext.Provider value={value}>{children}</SimContext.Provider>;
}

export function useFan(): FanApi {
  const value = useContext(SimContext);
  if (!value) throw new Error("useFan în afara SimProvider");
  return value;
}
