import { createLoop, type Loop } from "./loop";
import type { Config, RunState } from "../engine/types";

export type ToWorker =
  | { kind: "config"; config: Config }
  | { kind: "running"; running: boolean }
  | { kind: "speed"; speed: number }
  | { kind: "reset" };

export type FromWorker = { kind: "state"; state: RunState };

const scope = self as unknown as {
  postMessage: (data: FromWorker) => void;
  onmessage: ((event: MessageEvent<ToWorker>) => void) | null;
};

let loop: Loop | null = null;

scope.onmessage = (event: MessageEvent<ToWorker>) => {
  const message = event.data;
  if (message.kind === "config") {
    if (loop) {
      loop.setConfig(message.config);
    } else {
      loop = createLoop(message.config, (state) =>
        scope.postMessage({ kind: "state", state }),
      );
    }
    return;
  }
  if (!loop) return;
  if (message.kind === "running") loop.setRunning(message.running);
  else if (message.kind === "speed") loop.setSpeed(message.speed);
  else loop.reset();
};
