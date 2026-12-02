"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useFan } from "./SimProvider";

const STEPS = [
  { href: "/", label: "Eveniment" },
  { href: "/coada", label: "Coadă" },
  { href: "/checkout", label: "Checkout" },
  { href: "/bilet", label: "Bilet" },
];

export function SiteNav() {
  const pathname = usePathname();
  const { sim, position } = useFan();
  const onConsole = pathname === "/consola";

  // Ecranele fanului au bara lor, din design-ul dark.
  if (!onConsole) return null;

  return (
    <header className="sticky top-0 z-20 border-b border-hairline bg-paper/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-[1320px] flex-wrap items-center gap-2 px-3 py-3 sm:px-6">
        <Link href="/" className="display text-base sm:text-lg">
          Promenada Nibiru 2027
        </Link>
        <span className="pill mono bg-ink px-2 py-0.5 text-[9px] uppercase tracking-wide text-white">
          prototip EPS
        </span>
        <span className="pill mono hidden border border-pink/40 bg-pink-pale/40 px-2 py-0.5 text-[9px] uppercase tracking-wide text-ink sm:inline">
          date simulate, nu măsurate pe EPS
        </span>

        <nav className="order-last flex w-full items-center gap-1 overflow-x-auto sm:order-none sm:ml-auto sm:w-auto">
          {STEPS.map((step, index) => {
            const active = pathname === step.href;
            return (
              <Link
                key={step.href}
                href={step.href}
                className={`pill mono shrink-0 px-2.5 py-1 text-[10px] uppercase tracking-wide ${
                  active
                    ? "bg-pink text-white"
                    : "text-ink-soft hover:bg-paper-2"
                }`}
              >
                {index + 1}. {step.label}
              </Link>
            );
          })}
        </nav>

        <Link
          href={onConsole ? "/" : "/consola"}
          className={`pill shrink-0 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide ${
            onConsole
              ? "border border-hairline text-ink"
              : "bg-navy text-white"
          }`}
        >
          {onConsole ? "Înapoi la eveniment" : "Vezi ce se întâmplă în spate"}
        </Link>

        <span className="mono w-full text-[9.5px] uppercase tracking-wide text-ink-soft sm:w-auto">
          motor t+{sim.state.t}s · {sim.running ? "rulează" : "pauză"}
          {position !== null ? ` · locul tău: ${position}` : ""}
        </span>
      </div>
    </header>
  );
}
