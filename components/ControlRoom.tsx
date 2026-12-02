"use client";

import { track } from "@vercel/analytics";
import { Controls } from "./Controls";
import { FanCard } from "./FanCard";
import { CHART_SERIES, LiveChart } from "./LiveChart";
import { PriceLadder, tierAt } from "./PriceLadder";
import { ServerProof } from "./ServerProof";
import { queueLength } from "@/lib/engine/queue";
import type { LogEntry } from "@/lib/engine/types";
import { formatLei, formatNumber, formatWait } from "@/lib/format";
import { useSimulation } from "@/lib/useSimulation";

const SEVERITY: Record<LogEntry["severity"], string> = {
  info: "text-console-soft",
  good: "text-green",
  warn: "text-amber",
  error: "text-red",
};

function Kpi({
  label,
  value,
  sub,
  tone = "text-console-ink",
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: string;
}) {
  return (
    <div className="rounded-[16px] bg-console-2 p-3">
      <p className="mono text-[9.5px] uppercase tracking-[0.1em] text-console-soft">
        {label}
      </p>
      <p className={`display num mt-1 text-2xl leading-none ${tone}`}>{value}</p>
      {sub && (
        <p className="mono mt-1 text-[10px] leading-tight text-console-soft">
          {sub}
        </p>
      )}
    </div>
  );
}

export function ControlRoom() {
  const sim = useSimulation();
  const { state, config } = sim;
  const inQueue = queueLength(state.queue);
  const soldShare = state.soldTickets / Math.max(1, config.stock);
  const tier = tierAt(soldShare);

  const bars = [
    { label: "oameni serviți", value: state.humansServed, color: "bg-navy" },
    { label: "boți trecuți", value: state.botsPassed, color: "bg-pink" },
    { label: "holds expirate", value: state.holdsExpired, color: "bg-sky" },
    {
      label: "listă de revânzare",
      value: state.resaleList,
      color: "bg-pink-pale",
    },
  ];
  const maxBar = Math.max(1, ...bars.map((bar) => bar.value));

  return (
    <div id="control-room" className="flex flex-col gap-5">
      <div className="grid gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
        <Controls
          config={config}
          running={sim.running}
          speed={sim.speed}
          onPatch={sim.patchConfig}
          onProtections={(protections) => {
            if (
              !protections.fairQueue &&
              !protections.antiBot &&
              !protections.idempotentPayments
            ) {
              track("consola_fara_protectii");
            }
            sim.setProtections(protections);
          }}
          onStart={sim.start}
          onPause={sim.pause}
          onReset={sim.reset}
          onSpeed={sim.setSpeed}
        />

        <div className="flex min-w-0 flex-col gap-5">
          <section className="min-w-0 rounded-[24px] bg-console p-3 sm:p-5">
            <header className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="display text-xl text-console-ink">
                Consola operatorului
              </h2>
              <p className="mono text-[10px] uppercase tracking-wide text-console-soft">
                t+{state.t}s · {sim.running ? "rulează" : "pauză"} ·{" "}
                {sim.speed}x · motor: {sim.engine} · seed #{config.seed}
              </p>
            </header>

            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-8">
              <Kpi
                label="în coadă"
                value={formatNumber(inQueue)}
                sub={`shadow: ${formatNumber(state.shadowQueue)}`}
                tone="text-blue"
              />
              <Kpi
                label="bilete vândute"
                value={formatNumber(state.soldTickets)}
                sub={`${formatNumber(Math.round(soldShare * 100))}% din stoc`}
                tone="text-green"
              />
              <Kpi
                label="stoc rămas"
                value={formatNumber(state.stockRemaining)}
                sub={`rezervate: ${formatNumber(state.reservedTickets)}`}
              />
              <Kpi
                label="boți blocați"
                value={formatNumber(state.botsBlocked)}
                sub={`trecuți: ${formatNumber(state.botsPassed)}`}
              />
              <Kpi
                label="plăți căzute"
                value={formatNumber(state.paymentsFailed)}
                sub={`recuperate: ${formatNumber(state.paymentsRecovered)}`}
                tone="text-amber"
              />
              <Kpi
                label="vândut peste stoc"
                value={formatNumber(state.oversold)}
                sub={
                  state.oversold === 0
                    ? "zero. invariant ținut"
                    : "bilete care nu există"
                }
                tone={state.oversold === 0 ? "text-green" : "text-red"}
              />
              <Kpi
                label="p95 așteptare"
                value={formatWait(state.p95Wait)}
                sub={`erori: ${formatNumber(state.errorsTotal)}`}
                tone={state.errorsTotal > 0 ? "text-red" : "text-console-ink"}
              />
              <Kpi
                label="încasat"
                value={formatNumber(Math.round(state.revenue))}
                sub="lei"
              />
            </div>

            <div className="mono mt-4 flex flex-wrap gap-x-4 gap-y-1 text-[10px] uppercase tracking-wide">
              {CHART_SERIES.map((line) => (
                <span
                  key={line.key}
                  className="flex items-center gap-1.5"
                  style={{ color: line.color }}
                >
                  <span
                    className="inline-block h-[3px] w-4"
                    style={{ background: line.color }}
                  />
                  {line.label}
                </span>
              ))}
              <span className="flex items-center gap-1.5 text-blue">
                <span className="inline-block h-2.5 w-4 bg-blue/25 outline outline-1 outline-blue/50" />
                în coadă (axa dreapta)
              </span>
            </div>

            <div className="mt-1">
              <LiveChart series={state.series} />
            </div>

            <div className="mono mt-3 h-44 overflow-y-auto rounded-[16px] bg-console-2 p-3 text-[11px] leading-relaxed">
              {[...state.log].reverse().map((entry, index) => (
                <p key={`${entry.t}-${index}`} className="break-words">
                  <span className="text-console-soft">
                    [{String(Math.floor(entry.t / 60)).padStart(2, "0")}:
                    {String(entry.t % 60).padStart(2, "0")}]
                  </span>{" "}
                  <span className={SEVERITY[entry.severity]}>{entry.text}</span>
                </p>
              ))}
            </div>
          </section>

          <section className="rounded-[24px] border border-hairline bg-paper p-4 sm:p-5">
            <h3 className="display text-lg">Unde s-a dus valul</h3>
            <div className="mt-3 flex flex-col gap-3">
              {bars.map((bar) => (
                <div key={bar.label}>
                  <div className="mono flex items-baseline justify-between text-[11px] uppercase tracking-wide text-ink-soft">
                    <span>{bar.label}</span>
                    <span className="num font-semibold text-ink">
                      {formatNumber(bar.value)}
                    </span>
                  </div>
                  <div className="pill mt-1 h-3 w-full overflow-hidden bg-paper-2">
                    <div
                      className={`pill h-full ${bar.color} transition-[width] duration-300`}
                      style={{
                        width: `${Math.round((bar.value / maxBar) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <FanCard
          queueLength={inQueue}
          admittedTotal={state.admittedTotal}
          capacity={config.capacity}
          stock={config.stock}
          stockRemaining={state.stockRemaining}
          holdSeconds={config.holdSeconds}
          t={state.t}
        />

        <div className="rounded-[24px] border border-hairline bg-paper p-4 sm:p-6">
          <p className="mono text-[10px] uppercase tracking-[0.12em] text-ink-soft">
            preț pe trepte, nu pe senzație
          </p>
          <h3 className="display mt-1 text-2xl sm:text-3xl">
            Treapta de preț
          </h3>
          <p className="mt-2 text-[14px] text-ink-soft">
            Treapta curentă:{" "}
            <span className="font-semibold text-ink">{tier.label}</span>, la{" "}
            <span className="num font-semibold text-ink">{tier.price} lei</span>
            . Pastila se mută singură pe măsură ce stocul se vinde.
          </p>
          <PriceLadder share={soldShare} />
          <p className="mono mt-1 text-[10px] text-ink-soft">
            încasat până acum: {formatLei(Math.round(state.revenue))} · preț
            mediu configurat: {config.avgPrice} lei
          </p>
        </div>
      </div>

      <ServerProof />
    </div>
  );
}
