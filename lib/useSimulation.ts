"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DEFAULT_CONFIG } from "./engine/types";
import type { Config, Protections, RunState } from "./engine/types";
import { initialState } from "./engine/simulate";
import { createLoop, type Loop } from "./worker/loop";
import type { FromWorker, ToWorker } from "./worker/sim.worker";

export const SPEEDS = [1, 15, 60] as const;
export type Speed = (typeof SPEEDS)[number];

export const OPEN_BAR: Protections = {
  fairQueue: false,
  antiBot: false,
  idempotentPayments: false,
};

export const RECOMMENDED: Protections = {
  fairQueue: true,
  antiBot: true,
  idempotentPayments: true,
};

export interface Simulation {
  config: Config;
  state: RunState;
  running: boolean;
  speed: number;
  engine: "worker" | "fir principal";
  start(): void;
  pause(): void;
  reset(): void;
  setSpeed(speed: number): void;
  patchConfig(patch: Partial<Config>): void;
  setProtections(protections: Protections, run?: boolean): void;
}

export function useSimulation(): Simulation {
  const [config, setConfig] = useState<Config>(DEFAULT_CONFIG);
  const [state, setState] = useState<RunState>(() => initialState(DEFAULT_CONFIG));
  const [running, setRunning] = useState(false);
  const [speed, setSpeedState] = useState<number>(15);
  const [engine, setEngine] = useState<"worker" | "fir principal">("worker");

  const workerRef = useRef<Worker | null>(null);
  const loopRef = useRef<Loop | null>(null);
  const configRef = useRef(config);
  configRef.current = config;

  useEffect(() => {
    let alive = true;
    const emit = (next: RunState) => {
      if (alive) setState(next);
    };

    try {
      const worker = new Worker(
        new URL("./worker/sim.worker.ts", import.meta.url),
        { type: "module" },
      );
      worker.onmessage = (event: MessageEvent<FromWorker>) => {
        if (event.data.kind === "state") emit(event.data.state);
      };
      worker.postMessage({ kind: "config", config: configRef.current } as ToWorker);
      workerRef.current = worker;
      setEngine("worker");
      return () => {
        alive = false;
        worker.terminate();
        workerRef.current = null;
      };
    } catch {
      // Fallback: daca mediul nu da worker-e de modul, simularea merge pe
      // firul principal. Acelasi motor, acelasi rezultat, UI mai sacadat.
      const loop = createLoop(configRef.current, emit);
      loopRef.current = loop;
      setEngine("fir principal");
      return () => {
        alive = false;
        loop.stop();
        loopRef.current = null;
      };
    }
  }, []);

  const dispatch = useCallback((message: ToWorker) => {
    const worker = workerRef.current;
    if (worker) {
      worker.postMessage(message);
      return;
    }
    const loop = loopRef.current;
    if (!loop) return;
    if (message.kind === "config") loop.setConfig(message.config);
    else if (message.kind === "running") loop.setRunning(message.running);
    else if (message.kind === "speed") loop.setSpeed(message.speed);
    else loop.reset();
  }, []);

  const start = useCallback(() => {
    setRunning(true);
    dispatch({ kind: "running", running: true });
  }, [dispatch]);

  const pause = useCallback(() => {
    setRunning(false);
    dispatch({ kind: "running", running: false });
  }, [dispatch]);

  const reset = useCallback(() => {
    setRunning(false);
    dispatch({ kind: "running", running: false });
    dispatch({ kind: "reset" });
    setState(initialState(configRef.current));
  }, [dispatch]);

  const setSpeed = useCallback(
    (next: number) => {
      setSpeedState(next);
      dispatch({ kind: "speed", speed: next });
    },
    [dispatch],
  );

  /** Orice schimbare de config reporneste on-sale-ul: altfel rularea nu mai
   *  e reproductibila dintr-un seed plus un config. */
  const applyConfig = useCallback(
    (next: Config, keepRunning: boolean) => {
      setConfig(next);
      configRef.current = next;
      setState(initialState(next));
      dispatch({ kind: "config", config: next });
      dispatch({ kind: "running", running: keepRunning });
      setRunning(keepRunning);
    },
    [dispatch],
  );

  const patchConfig = useCallback(
    (patch: Partial<Config>) => {
      applyConfig({ ...configRef.current, ...patch }, running);
    },
    [applyConfig, running],
  );

  const setProtections = useCallback(
    (protections: Protections, run = true) => {
      applyConfig({ ...configRef.current, protections }, run);
    },
    [applyConfig],
  );

  return {
    config,
    state,
    running,
    speed,
    engine,
    start,
    pause,
    reset,
    setSpeed,
    patchConfig,
    setProtections,
  };
}
