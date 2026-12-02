import { initialState, step } from "../engine/simulate";
import type { Config, RunState } from "../engine/types";

/**
 * Bucla de timp. Tine starea si cheama step() de atatea ori cat cere viteza.
 * Sta separat de motor ca acelasi cod sa ruleze in worker si, daca worker-ul
 * nu e disponibil, pe firul principal.
 */
export interface Loop {
  setConfig(config: Config): void;
  setRunning(running: boolean): void;
  setSpeed(speed: number): void;
  reset(): void;
  stop(): void;
}

const TICK_MS = 250;
const MAX_STEPS_PER_TICK = 400;

export function createLoop(
  initial: Config,
  emit: (state: RunState) => void,
): Loop {
  let config = initial;
  let state = initialState(config);
  let running = false;
  let speed = 15;
  let due = 0;
  let dirty = true;

  const timer = setInterval(() => {
    let ran = 0;
    if (running && !state.finished) {
      due += (speed * TICK_MS) / 1000;
      const steps = Math.min(MAX_STEPS_PER_TICK, Math.floor(due));
      due -= steps;
      for (let i = 0; i < steps; i += 1) {
        state = step(state, config);
        ran += 1;
      }
    }
    if (ran > 0 || dirty) {
      dirty = false;
      emit(state);
    }
  }, TICK_MS);

  return {
    setConfig(next: Config) {
      config = next;
      state = initialState(config);
      due = 0;
      dirty = true;
    },
    setRunning(next: boolean) {
      running = next;
      dirty = true;
    },
    setSpeed(next: number) {
      speed = next;
    },
    reset() {
      state = initialState(config);
      due = 0;
      dirty = true;
    },
    stop() {
      clearInterval(timer);
    },
  };
}
