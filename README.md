# EPS On-Sale Engine

**Live: https://eps-onsale.vercel.app**

## Ce e

Un prototip de control room pentru primele 90 de secunde ale unui on-sale. Teza
lui: un on-sale nu e o pagină de checkout, e un eveniment de infrastructură.
Pagina rulează un model determinist al unei lansări de bilete (100.000 de
oameni, 40.000 de bilete, 35% trafic automat, 12% plăți care cad) și arată ce
se rupe când protecțiile lipsesc. Butonul **Scoate protecțiile** și contorul
**vândut peste stoc** sunt demo-ul: cu protecții active contorul stă fix pe 0,
fără ele urcă, pentru că retry-ul unei plăți căzute devine a doua comandă.

## Cele cinci ecrane

- `/` **eveniment** — lineup, trei categorii de bilet, graficul în trepte al
  prețului cu pastila „Tu ești aici", buton „Cumpără bilet".
- `/coada` **sala de așteptare** — poziția reală scăzând din motor, estimare
  de intrare, câți sunt în față, bilete rămase, plus explicația de ce coada e
  corectă (poziția e fixată într-un token semnat; refresh-ul nu te urcă).
- `/checkout` — cronometru de hold care curge în timpul evenimentului,
  cantitate, plată în rate cu 10 lei acum, și un buton de plată care poate fi
  apăsat de două ori intenționat: a doua trimitere se lovește de cheia de
  idempotență și nu creează a doua comandă.
- `/bilet` — cod generat, badge „validare offline", și trei acțiuni:
  transferă, revinde cu preț plafonat, upgrade.
- `/consola` — control room-ul operatorului, cu butonul „Scoate protecțiile".

Toate cinci împart aceeași stare de motor printr-un context în layout, deci
navigarea nu repornește simularea. Dacă stocul se termină cât timp fanul e în
coadă, nu primește eroare: intră pe lista de revânzare, cu explicație.

## Cum se rulează local

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # vitest, 16 teste pe motor
npm run typecheck  # tsc --noEmit
npm run build
```

Opțional: `QUEUE_SECRET` pentru semnarea tokenurilor de coadă (fără el merge
un secret de dev).

## Arhitectura în 10 rânduri

1. `lib/engine/` e un modul pur: fără React, fără Next, fără DOM, fără ceas.
2. `step(state, config) => state` e o funcție pură; același seed plus același
   config dau exact aceeași rulare, deci un on-sale care a mers prost se poate
   reproduce.
3. Aleatorul vine din `rng.ts` (mulberry32), cu starea PRNG ținută în stare.
4. `arrivals.ts` concentrează sosirile în față: `audience * k * exp(-t/tau)`.
5. `queue.ts` e o coadă FIFO pe bucket-uri de o secundă; fără protecție,
   admisia servește dinspre cel mai nou și cei vechi flămânzesc.
6. `inventory.ts` ține stocul cu rezervări pe TTL și expune `InventoryStore`.
7. `payments.ts` decide verdictul la 22s: recuperare cu idempotență, comenzi
   duble fără ea.
8. `lib/worker/sim.worker.ts` rulează același motor într-un Web Worker și
   postează starea la 4 fps, ca UI-ul să nu se blocheze; dacă worker-ul nu e
   disponibil, aceeași buclă merge pe firul principal.
9. UI-ul e o singură pagină cu tokeni CSS; graficele sunt Canvas 2D scris de
   mână, fără librărie de charting.
10. Trei route handlers reale în `app/api/` fac partea de server.

## Ce e simulat și ce e cod real de server

**Simulat** (motor determinist, în browser): sosirile, scoringul anti-bot,
sala de așteptare, ritmul de admisie, conversia, p95-ul de așteptare, holdurile
expirate, lista de revânzare, jurnalul de evenimente. Cifrele de pe pagină sunt
generate de model, **nu măsurate pe trafic real EPS** — eticheta asta stă și pe
pagină.

**Cod real de server** (rulează pe Vercel, nu în client):

- `POST /api/queue/token` emite un token semnat HMAC-SHA256 cu
  `{position, issuedAt, eventId, nonce}`; `GET /api/queue/token?t=…` verifică
  semnătura în timp constant. Butonul „Falsifică poziția” modifică payloadul și
  păstrează semnătura: serverul răspunde 401.
- `POST /api/inventory/reserve` cere `Idempotency-Key`. Aceeași cheie trimisă
  de două ori întoarce aceeași rezervare și stocul nu scade a doua oară.
- `POST /api/payments/webhook` e idempotent pe `paymentId`, cu retry și backoff
  exponențial simulat (2s, 4s), iar la eșec definitiv eliberează rezervarea.

Store-ul e **în memorie**, în spatele interfeței `InventoryStore`
(`MemoryInventoryStore`). Pe serverless memoria nu persistă între instanțe și
nu e partajată între ele, deci nu e o bază de date: e implementarea de
referință. Interfața există exact ca să se schimbe cu Redis — DECRBY atomic pe
cheia de stoc, TTL pe rezervare, SET NX pe Idempotency-Key — fără să se atingă
logica de deasupra.

## De ce două suprafețe

Brandul e luminos: fundal alb, roz intens pe pill-uri, titluri majuscule
grotesc, carduri cu rază mare — limbajul vizual de pe nibiru.net. Panoul de
date al operatorului stă pe un card inset aproape negru, cu ambru pe admisii,
albastru pe coadă, verde pe vânzări, roșu pe erori. Justificarea e reală:
**fanul vede brandul, operatorul vede o consolă de monitorizare.** Două
suprafețe, două limbaje, amândouă intenționate. Graficul în trepte al prețului
cu pastila roz „Tu ești aici” e împrumutat direct de pe homepage-ul lor.

## Analitică

Vercel Web Analytics e montat în `app/layout.tsx` (`<Analytics />` din
`@vercel/analytics/next`). Dă vizite pe fiecare rută, deci pâlnia se citește
direct: `/` → `/coada` → `/checkout` → `/bilet`, plus cine deschide
`/consola`. Peste asta sunt șase evenimente proprii:

| Eveniment | Când se trimite |
|---|---|
| `intra_in_coada` | fanul apasă „intră în sala de așteptare" (cu categoria și prețul) |
| `admis_la_checkout` | poziția a ajuns la zero și există stoc |
| `stoc_epuizat_revanzare` | poziția a ajuns la zero, dar stocul s-a terminat |
| `plata_confirmata` | webhook-ul a întors `captured` (bilete, total, rate) |
| `dublura_oprita` | a doua trimitere a aceleiași comenzi a fost deduplicată |
| `consola_fara_protectii` | cineva a apăsat „Scoate protecțiile" în consolă |

Trebuie activat o dată din dashboard: proiect → tab-ul Analytics → Enable.
Datele apar doar din vizite reale pe domeniul de producție.

## Ce aș tăia și ce aș construi mai departe

**Aș tăia:** sliderele de public și durată (un operator nu reglează publicul,
îl primește), lista de revânzare din KPI-uri, selectorul de 1x.

**Aș construi mai departe:** (1) motorul rulat pe server, cu rulări salvate și
comparate două câte două, ca un post-mortem de on-sale să fie un link; (2)
`InventoryStore` pe Redis plus un test de concurență reală, nu doar unitar; (3)
tokenul de coadă legat de un Edge Middleware care respinge înainte de origin;
(4) scoring anti-bot pe semnale reale (ASN, vârsta sesiunii, cadență) în loc de
o fracțiune; (5) prețul dinamic pe trepte, cu AI pe istoric, abia după ce
există istoric.
