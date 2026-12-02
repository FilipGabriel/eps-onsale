"use client";

import { useEffect, useRef } from "react";

export interface PriceTier {
  label: string;
  price: number;
  upTo: number;
}

export const TIERS: PriceTier[] = [
  { label: "Early bird", price: 299, upTo: 0.2 },
  { label: "Faza 1", price: 349, upTo: 0.45 },
  { label: "Faza 2", price: 399, upTo: 0.75 },
  { label: "Last call", price: 449, upTo: 1 },
];

export function tierAt(share: number): PriceTier {
  for (const tier of TIERS) if (share <= tier.upTo) return tier;
  return TIERS[TIERS.length - 1];
}

/**
 * Graficul in trepte al preţului, cu pastila roz „Tu eşti aici" pe poziţia
 * curentă. Formă împrumutată de pe homepage-ul Nibiru, aceeaşi citire:
 * fanul vede imediat cât mai are până la treapta următoare.
 */
export function PriceLadder({ share }: { share: number }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const shareRef = useRef(share);
  shareRef.current = share;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const host = canvas.parentElement;

    const draw = () => {
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const width = host?.clientWidth ?? 600;
      const height = host?.clientHeight ?? 220;
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const padL = 40;
      const padR = 16;
      const padT = 34;
      const padB = 28;
      const plotW = Math.max(10, width - padL - padR);
      const plotH = Math.max(10, height - padT - padB);
      const minPrice = TIERS[0].price - 40;
      const maxPrice = TIERS[TIERS.length - 1].price + 30;
      const x = (s: number) => padL + Math.min(1, Math.max(0, s)) * plotW;
      const y = (p: number) =>
        padT + plotH - ((p - minPrice) / (maxPrice - minPrice)) * plotH;

      ctx.font = "500 10px 'IBM Plex Mono', ui-monospace, monospace";
      ctx.strokeStyle = "#e6e2dc";
      ctx.lineWidth = 1;
      for (const tier of TIERS) {
        ctx.beginPath();
        ctx.moveTo(padL, y(tier.price));
        ctx.lineTo(padL + plotW, y(tier.price));
        ctx.stroke();
        ctx.fillStyle = "#5b6472";
        ctx.textAlign = "right";
        ctx.fillText(`${tier.price}`, padL - 6, y(tier.price) + 3);
      }

      // Treptele.
      const path: [number, number][] = [];
      let from = 0;
      for (const tier of TIERS) {
        path.push([x(from), y(tier.price)]);
        path.push([x(tier.upTo), y(tier.price)]);
        from = tier.upTo;
      }

      ctx.beginPath();
      ctx.moveTo(path[0][0], padT + plotH);
      for (const [px, py] of path) ctx.lineTo(px, py);
      ctx.lineTo(path[path.length - 1][0], padT + plotH);
      ctx.closePath();
      ctx.fillStyle = "rgba(255, 194, 221, 0.45)";
      ctx.fill();

      ctx.beginPath();
      path.forEach(([px, py], index) => {
        if (index === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.strokeStyle = "#1d1247";
      ctx.lineWidth = 2.5;
      ctx.lineJoin = "miter";
      ctx.stroke();

      ctx.textAlign = "left";
      ctx.fillStyle = "#5b6472";
      let labelFrom = 0;
      for (const tier of TIERS) {
        const cx = x((labelFrom + tier.upTo) / 2);
        ctx.textAlign = "center";
        ctx.fillText(tier.label.toUpperCase(), cx, padT + plotH + 16);
        labelFrom = tier.upTo;
      }

      // Pastila „Tu eşti aici".
      const current = Math.min(0.999, Math.max(0, shareRef.current));
      const tier = tierAt(current);
      const px = x(current);
      const py = y(tier.price);

      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px, padT + plotH);
      ctx.strokeStyle = "rgba(255, 46, 147, 0.4)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 3]);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.beginPath();
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fillStyle = "#ff2e93";
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.stroke();

      const text = "TU EȘTI AICI";
      ctx.font = "700 10px 'IBM Plex Mono', ui-monospace, monospace";
      const textWidth = ctx.measureText(text).width;
      const pillW = textWidth + 20;
      const pillH = 22;
      const pillX = Math.min(
        width - pillR(pillW),
        Math.max(padL, px - pillW / 2),
      );
      const pillY = Math.max(4, py - 32);
      ctx.beginPath();
      ctx.roundRect(pillX, pillY, pillW, pillH, 999);
      ctx.fillStyle = "#ff2e93";
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.fillText(text, pillX + pillW / 2, pillY + 14);

      function pillR(w: number) {
        return w + 4;
      }
    };

    draw();
    const observer = new ResizeObserver(draw);
    if (host) observer.observe(host);
    return () => observer.disconnect();
  }, [share]);

  return (
    <div className="relative h-[200px] w-full">
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}
