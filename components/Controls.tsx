"use client";

import type { Config, Protections } from "@/lib/engine/types";
import { formatNumber } from "@/lib/format";
import { OPEN_BAR, RECOMMENDED, SPEEDS } from "@/lib/useSimulation";

interface Props {
  config: Config;
  running: boolean;
  speed: number;
  onPatch: (patch: Partial<Config>) => void;
  onProtections: (protections: Protections) => void;
  onStart: () => void;
  onPause: () => void;
  onReset: () => void;
  onSpeed: (speed: number) => void;
}

function Slider({
  label,
  value,
  min,
  max,
  stepSize,
  display,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  stepSize: number;
  display: string;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block">
      <span className="mono flex items-baseline justify-between text-[11px] uppercase tracking-wide text-ink-soft">
        {label}
        <span className="text-[12px] font-semibold text-ink">{display}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={stepSize}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        aria-label={label}
      />
    </label>
  );
}

function Toggle({
  label,
  hint,
  on,
  onChange,
}: {
  label: string;
  hint: string;
  on: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!on)}
      aria-pressed={on}
      className={`flex w-full items-center gap-3 rounded-[16px] border px-3 py-2.5 text-left transition-colors ${
        on
          ? "border-pink/35 bg-pink-pale/35"
          : "border-hairline bg-paper-2 hover:border-ink-soft/40"
      }`}
    >
      <span
        className={`pill relative h-5 w-9 shrink-0 transition-colors ${
          on ? "bg-pink" : "bg-ink-soft/35"
        }`}
      >
        <span
          className={`pill absolute top-0.5 h-4 w-4 bg-white transition-all ${
            on ? "left-[18px]" : "left-0.5"
          }`}
        />
      </span>
      <span className="min-w-0">
        <span className="block text-[13px] font-semibold leading-tight">
          {label}
        </span>
        <span className="mono block text-[10px] leading-tight text-ink-soft">
          {hint}
        </span>
      </span>
    </button>
  );
}

export function Controls({
  config,
  running,
  speed,
  onPatch,
  onProtections,
  onStart,
  onPause,
  onReset,
  onSpeed,
}: Props) {
  const guards = config.protections;
  const allOn =
    guards.fairQueue && guards.antiBot && guards.idempotentPayments;
  const allOff =
    !guards.fairQueue && !guards.antiBot && !guards.idempotentPayments;

  return (
    <aside className="rounded-[24px] border border-hairline bg-paper p-4 shadow-[0_1px_2px_rgba(14,17,22,0.04)] sm:p-5">
      <h2 className="display text-xl">Pupitrul</h2>
      <p className="mono mt-1 text-[10px] uppercase tracking-wide text-ink-soft">
        orice schimbare repornește on-sale-ul
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={running ? onPause : onStart}
          className="pill bg-pink px-5 py-2.5 text-[13px] font-bold uppercase tracking-wide text-white transition-transform hover:scale-[1.02]"
        >
          {running ? "Pauză" : "Pornește on-sale"}
        </button>
        <button
          type="button"
          onClick={onReset}
          className="pill border border-hairline px-4 py-2.5 text-[13px] font-semibold uppercase tracking-wide hover:border-ink-soft/50"
        >
          Reset
        </button>
      </div>

      <div className="mt-3 flex flex-col gap-2">
        <button
          type="button"
          onClick={() => onProtections(OPEN_BAR)}
          className={`pill border-2 px-4 py-2.5 text-[13px] font-bold uppercase tracking-wide transition-colors ${
            allOff
              ? "border-red bg-red text-white"
              : "border-red/60 text-red hover:bg-red/10"
          }`}
        >
          Scoate protecțiile
        </button>
        <button
          type="button"
          onClick={() => onProtections(RECOMMENDED)}
          className={`pill border-2 px-4 py-2.5 text-[13px] font-bold uppercase tracking-wide transition-colors ${
            allOn
              ? "border-navy bg-navy text-white"
              : "border-navy/50 text-navy hover:bg-navy/10"
          }`}
        >
          Configurația recomandată
        </button>
      </div>

      <div className="mt-4 flex items-center gap-1 rounded-[999px] border border-hairline p-1">
        {SPEEDS.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => onSpeed(option)}
            className={`pill mono flex-1 px-2 py-1.5 text-[11px] font-semibold ${
              speed === option ? "bg-ink text-white" : "text-ink-soft"
            }`}
          >
            {option}x
          </button>
        ))}
      </div>

      <div className="mt-5 flex flex-col gap-3">
        <Toggle
          label="Coadă corectă"
          hint="sală de așteptare, admisie FIFO"
          on={guards.fairQueue}
          onChange={(next) =>
            onProtections({ ...guards, fairQueue: next })
          }
        />
        <Toggle
          label="Anti-bot"
          hint="scoring + shadow queue"
          on={guards.antiBot}
          onChange={(next) => onProtections({ ...guards, antiBot: next })}
        />
        <Toggle
          label="Plăți idempotente"
          hint="Idempotency-Key + retry"
          on={guards.idempotentPayments}
          onChange={(next) =>
            onProtections({ ...guards, idempotentPayments: next })
          }
        />
      </div>

      <div className="mt-5 flex flex-col gap-3.5 border-t border-hairline pt-4">
        <Slider
          label="Public"
          value={config.audience}
          min={10000}
          max={300000}
          stepSize={5000}
          display={formatNumber(config.audience)}
          onChange={(audience) => onPatch({ audience })}
        />
        <Slider
          label="Durata valului"
          value={config.waveSeconds}
          min={60}
          max={1200}
          stepSize={30}
          display={`${config.waveSeconds}s`}
          onChange={(waveSeconds) => onPatch({ waveSeconds })}
        />
        <Slider
          label="Stoc"
          value={config.stock}
          min={1000}
          max={120000}
          stepSize={1000}
          display={formatNumber(config.stock)}
          onChange={(stock) => onPatch({ stock })}
        />
        <Slider
          label="Trafic automat"
          value={Math.round(config.botShare * 100)}
          min={0}
          max={80}
          stepSize={1}
          display={`${Math.round(config.botShare * 100)}%`}
          onChange={(value) => onPatch({ botShare: value / 100 })}
        />
        <Slider
          label="Plăți care cad"
          value={Math.round(config.failRate * 100)}
          min={0}
          max={40}
          stepSize={1}
          display={`${Math.round(config.failRate * 100)}%`}
          onChange={(value) => onPatch({ failRate: value / 100 })}
        />
        <Slider
          label="Capacitate"
          value={config.capacity}
          min={50}
          max={2000}
          stepSize={50}
          display={`${formatNumber(config.capacity)} com./s`}
          onChange={(capacity) => onPatch({ capacity })}
        />
        <Slider
          label="TTL hold"
          value={Math.round(config.holdSeconds / 60)}
          min={1}
          max={20}
          stepSize={1}
          display={`${Math.round(config.holdSeconds / 60)} min`}
          onChange={(value) => onPatch({ holdSeconds: value * 60 })}
        />
        <Slider
          label="Seed"
          value={config.seed}
          min={1}
          max={40}
          stepSize={1}
          display={`#${config.seed}`}
          onChange={(seed) => onPatch({ seed })}
        />
      </div>
    </aside>
  );
}
