"use client";

import { useEffect, useRef } from "react";
import type { Tick } from "@/lib/engine/types";

const WINDOW = 240;

export const CHART_SERIES = [
  { key: "requests", label: "cereri/s", color: "#8c9bb0" },
  { key: "admitted", label: "admiși/s", color: "#ffb000" },
  { key: "sold", label: "vândute/s", color: "#35c28f" },
  { key: "errors", label: "erori/s", color: "#ff5c5c" },
] as const;

function niceMax(value: number): number {
  if (value <= 10) return 10;
  const exponent = Math.floor(Math.log10(value));
  const base = 10 ** exponent;
  for (const factor of [1, 1.5, 2, 3, 5, 7.5, 10]) {
    if (value <= base * factor) return base * factor;
  }
  return base * 10;
}

export function LiveChart({ series }: { series: Tick[] }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const seriesRef = useRef<Tick[]>(series);
  seriesRef.current = series;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const host = canvas.parentElement;

    const draw = () => {
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const width = host?.clientWidth ?? 600;
      const height = host?.clientHeight ?? 300;
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const padL = 44;
      const padR = 46;
      const padT = 12;
      const padB = 22;
      const plotW = Math.max(10, width - padL - padR);
      const plotH = Math.max(10, height - padT - padB);
      const data = seriesRef.current.slice(-WINDOW);

      ctx.font = "500 10px 'IBM Plex Mono', ui-monospace, monospace";
      ctx.strokeStyle = "#263141";
      ctx.lineWidth = 1;

      let maxRate = 10;
      let maxQueue = 10;
      for (const tick of data) {
        maxRate = Math.max(maxRate, tick.requests, tick.admitted, tick.sold, tick.errors);
        maxQueue = Math.max(maxQueue, tick.queueLength);
      }
      maxRate = niceMax(maxRate);
      maxQueue = niceMax(maxQueue);

      // Grila orizontala plus axa din stanga (pe secunda) si din dreapta (coada).
      for (let row = 0; row <= 4; row += 1) {
        const y = padT + (plotH * row) / 4;
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(padL + plotW, y);
        ctx.stroke();
        const rate = (maxRate * (4 - row)) / 4;
        const queue = (maxQueue * (4 - row)) / 4;
        ctx.fillStyle = "#8c9bb0";
        ctx.textAlign = "right";
        ctx.fillText(Math.round(rate).toString(), padL - 6, y + 3);
        ctx.fillStyle = "#5aa9ff";
        ctx.textAlign = "left";
        ctx.fillText(
          queue >= 1000 ? `${Math.round(queue / 1000)}k` : Math.round(queue).toString(),
          padL + plotW + 6,
          y + 3,
        );
      }

      if (data.length < 2) {
        ctx.fillStyle = "#8c9bb0";
        ctx.textAlign = "center";
        ctx.font = "500 11px 'IBM Plex Mono', ui-monospace, monospace";
        ctx.fillText(
          "apasă PORNEȘTE ON-SALE",
          padL + plotW / 2,
          padT + plotH / 2,
        );
        return;
      }

      const t0 = data[0].t;
      const t1 = Math.max(data[data.length - 1].t, t0 + 1);
      const x = (t: number) => padL + ((t - t0) / (t1 - t0)) * plotW;
      const yRate = (v: number) => padT + plotH - (v / maxRate) * plotH;
      const yQueue = (v: number) => padT + plotH - (v / maxQueue) * plotH;

      // Etichete de timp, la fiecare 60s de timp de eveniment.
      const stepT = Math.max(30, Math.ceil((t1 - t0) / 6 / 30) * 30);
      ctx.fillStyle = "#8c9bb0";
      ctx.textAlign = "center";
      for (let t = Math.ceil(t0 / stepT) * stepT; t <= t1; t += stepT) {
        ctx.strokeStyle = "#1b2532";
        ctx.beginPath();
        ctx.moveTo(x(t), padT);
        ctx.lineTo(x(t), padT + plotH);
        ctx.stroke();
        ctx.fillText(`${t}s`, x(t), padT + plotH + 14);
      }

      // Coada, ca suprafata in spate, pe axa din dreapta.
      ctx.beginPath();
      ctx.moveTo(x(data[0].t), padT + plotH);
      for (const tick of data) ctx.lineTo(x(tick.t), yQueue(tick.queueLength));
      ctx.lineTo(x(data[data.length - 1].t), padT + plotH);
      ctx.closePath();
      ctx.fillStyle = "rgba(90, 169, 255, 0.14)";
      ctx.fill();
      ctx.strokeStyle = "rgba(90, 169, 255, 0.55)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      data.forEach((tick, index) => {
        const px = x(tick.t);
        const py = yQueue(tick.queueLength);
        if (index === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();

      // Cele patru linii.
      for (const line of CHART_SERIES) {
        ctx.strokeStyle = line.color;
        ctx.lineWidth = line.key === "errors" ? 1.8 : 1.5;
        ctx.beginPath();
        data.forEach((tick, index) => {
          const px = x(tick.t);
          const py = yRate(tick[line.key]);
          if (index === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
      }
    };

    draw();
    const observer = new ResizeObserver(draw);
    if (host) observer.observe(host);
    return () => observer.disconnect();
  }, [series]);

  return (
    <div className="relative h-[260px] w-full sm:h-[300px]">
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}
