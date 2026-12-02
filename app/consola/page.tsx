import { Architecture } from "@/components/Architecture";
import { ControlRoom } from "@/components/ControlRoom";

export default function ConsolePage() {
  return (
    <main className="mx-auto w-full max-w-[1320px] px-3 pb-20 sm:px-6">
      <section className="border-b border-hairline py-8 sm:py-12">
        <p className="mono text-[10px] uppercase tracking-[0.14em] text-ink-soft">
          consola operatorului · date simulate, nu măsurate pe EPS
        </p>
        <h1 className="display mt-2 max-w-[22ch] text-[32px] leading-[0.92] sm:text-[54px] lg:text-[68px]">
          Un on-sale nu e o pagină de checkout.{" "}
          <span className="text-pink">E un eveniment de infrastructură.</span>
        </h1>
        <p className="mt-5 max-w-[62ch] text-[15px] leading-relaxed text-ink-soft sm:text-[17px]">
          Același motor care mișcă coada fanului rulează aici la 60x, cu toate
          contoarele la vedere. Pornește on-sale-ul, apoi apasă „Scoate
          protecțiile” și uită-te la contorul „vândut peste stoc”.
        </p>
      </section>

      <section className="py-6">
        <ControlRoom />
      </section>

      <section className="py-6">
        <p className="mono text-[10px] uppercase tracking-[0.12em] text-ink-soft">
          arhitectura pe care rulează
        </p>
        <h2 className="display mt-1 text-3xl sm:text-4xl">
          Fluxul unui on-sale
        </h2>
        <p className="mt-2 max-w-[62ch] text-[15px] text-ink-soft">
          Cutiile 1–3 se întâmplă înainte de ora H, 4–6 în primele secunde, 7–9
          după admisie. Prototipul implementează pe server cutiile 2, 6 și 8;
          restul sunt modelate în motorul de simulare.
        </p>
        <div className="mt-4 overflow-hidden rounded-[24px] border border-hairline bg-paper-2 p-3 sm:p-5">
          <Architecture />
        </div>
      </section>

      <footer className="mono border-t border-hairline pt-5 text-[11px] leading-relaxed text-ink-soft">
        Prototip pentru Event Platform Systems. Motor determinist: același seed
        plus același config dau exact aceeași rulare, deci un on-sale care a
        mers prost se poate reproduce. Cifrele de pe pagină sunt generate de
        model, nu măsurate pe trafic real.
      </footer>
    </main>
  );
}
