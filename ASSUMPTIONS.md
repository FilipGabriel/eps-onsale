# Presupuneri

Regula zero din brief: unde ceva nu era clar, am ales varianta rezonabilă și am
mers înainte. Aici sunt toate.

## Despre livrare

1. **Locul proiectului.** Comanda din brief (`npx create-next-app@15
   eps-onsale`) creează un subfolder al directorului de lucru, care aici e un
   proiect Expo (`boxapp`). Proiectul Next e deci `boxapp/eps-onsale`, complet
   independent: are propriul `package.json`, propriul tsconfig, propriul
   deploy. Nu am comis nimic în repo-ul părinte.
2. **URL-ul live.** `eps-onsale.vercel.app` era liber, deci domeniul de
   producție e scurt. Celelalte alias-uri (cele cu slug de echipă) răspund 302
   din cauza protecției de deployment a contului; cel scurt e public.
3. **2FA.** Contul Vercel a cerut activarea 2FA înainte de primul deploy din
   CLI. Pasul l-a făcut omul, nu eu.

## Despre model

4. **Pasul e 1 secundă** de timp de eveniment, exact ca în brief. Tot ce e
   „pe secundă" e per pas.
5. **Rezervările se țin agregat**, un bucket pe secundă, nu un obiect pe
   persoană: același comportament, dar starea rămâne mică și comparabilă cu
   deep equal în testul de determinism.
6. **Sosirile fracționare** se reportează prin carry în pasul următor, altfel
   rotunjirea pierde zeci de mii de sosiri și testul integralei cade.
7. **Fără coadă corectă, admisia e LIFO.** Briefu-l spune că fără coadă
   cererile lovesc direct stocul; am modelat asta ca „cine dă refresh acum
   trece peste cine așteaptă de trei minute". De aici vine și explozia p95.
8. **p95 de așteptare** e percentila 95 ponderată pe persoane, calculată din
   vârsta bucket-urilor la momentul admisiei pe o fereastră glisantă de 60s,
   **plus** vârsta celor care încă așteaptă. Fără a doua parte, un sistem
   nedrept ar arăta p95 mic exact pentru că servește numai sosirile noi — ceea
   ce ar fi o minciună.
9. **Comenzile duble fără coadă.** Briefu-l cere comenzi duble și în absența
   cozii. Le-am legat de erori: 6% din cei care primesc 5xx retrimit comanda.
   Cu plăți idempotente a doua trecere e deduplicată (contorul „dublate
   deduplicate"); fără ele se vinde peste stoc. Așa `oversold` rămâne exact 0
   de fiecare dată când idempotența e activă, cum cere testul.
10. **Binomiala** e trasă exact pentru n ≤ 24 și cu aproximare normală peste,
    ca 250 de comenzi pe secundă să nu însemne 250 de trageri pe pas.
11. **Biletele per comandă** (1,8 la oameni, 2,6 la boți) se rotunjesc cu
    carry; partițiile de bilete se fac prin scădere, nu prin a doua rotunjire,
    ca invariantul să rămână exact.
12. **Lista de revânzare** se adună dar nu se re-servește din stocul întors de
    la holduri expirate. E o listă, nu o a doua coadă.
13. **Prețul.** Config-ul are un preț mediu (420 lei) folosit pentru încasări.
    Treptele din graficul de preț (299/349/399/449) sunt ilustrative, pentru
    detaliul vizual preluat de pe nibiru.net, și nu intră în încasări.
14. **Orice schimbare de config repornește rularea.** Altfel o rulare nu mai e
    reproductibilă dintr-un seed plus un config, și exact asta e argumentul
    motorului.

## Despre server

15. **Store în memorie**, cerut explicit de brief. Pe serverless nu persistă
    între instanțe; interfața `InventoryStore` există ca să se schimbe cu Redis.
    Stocul rutei de inventar (40.000) e separat de stocul simulării.
16. **`QUEUE_SECRET`** are fallback de dev, ca prototipul să funcționeze fără
    variabile de mediu configurate. În producție ar fi obligatoriu.
17. **Webhook-ul** consideră eșecul definitiv după 3 încercări, cu backoff 2s
    și 4s. Un verdict final (`captured` / `released`) nu se mai aplică a doua
    oară, oricâte retry-uri trimite procesatorul.
18. **Fără autentificare** pe rute: e un prototip public, nu are conturi.

## Despre identitate vizuală

19. **Culorile Nibiru** sunt cele din brief (`#ff2e93`, `#b8dcf0`, `#ffc2dd`,
    violet închis spre navy). Nu le-am sampleat din browser pe site-ul lor:
    în 70 de minute am preferat să le iau ca date și să pun timpul în motor.
20. **Fonturi:** Archivo (700/800, majuscule, tracking strâns) pentru titluri,
    Inter pentru corp, IBM Plex Mono pentru etichete de date și log, toate de
    pe Google Fonts prin `next/font`.
21. **Numerele se formatează manual**, nu cu `Intl`: ICU diferă între Node și
    browser și ar produce neconcordanțe la hidratare.
22. **Tema întunecată** e folosită numai pe panoul operatorului, ca în brief.
    Restul paginii e luminos, ca site-ul lor.

## Despre fluxul fanului (cerut după primele 70 de minute)

23. **Patru ecrane, o singură stare.** Simularea stă într-un context din
    `app/layout.tsx`, deci navigarea între `/`, `/coada`, `/checkout`,
    `/bilet` și `/consola` nu remontează worker-ul și nu pierde poziția din
    coadă.
24. **Poziția de start.** Un fan care intră la t=0 n-ar avea pe nimeni în
    față, deci sala de așteptare n-ar demonstra nimic. Dacă on-sale-ul abia a
    început, poziția e numărul de oameni care sosesc în primele 20 de secunde,
    calculat din aceeași curbă de sosiri: ai apăsat la 10:00:00 odată cu primul
    val. După primele 20 de secunde, poziția e lungimea reală a cozii.
25. **Cronometrul de hold curge în timpul evenimentului** (`t` din motor).
    Ca să nu însemne 30 de secunde de ceas la 15x, viteza simulării trece
    automat pe 1x în clipa admisiei: din acel moment ceasul fanului e ceasul
    real și TTL-ul de 8 minute chiar durează 8 minute. Expirarea se poate
    demonstra ridicând viteza din consolă și lăsând cronometrul să curgă.
26. **Codul de pe bilet e o matrice deterministă** derivată din codul comenzii,
    cu pătratele de reper în colțuri, nu un QR scanabil: un encoder QR real nu
    încape în bugetul de timp, iar o librărie de QR n-ar fi arătat nimic
    despre arhitectură. E etichetat pe bilet ca „cod de demonstrație".
27. **Transferul, revânzarea plafonată și upgrade-ul** sunt explicate, nu
    implementate: fiecare ar cere emitere de token nou și invalidarea celui
    vechi, adică exact aceeași logică de idempotență, pe alt obiect.
28. **Plata în rate** (10 lei acum, restul în 3 rate) e afișată ca opțiune și
    calculată, dar nu există un furnizor de creditare în prototip.
29. **Refresh-ul nu te scoate din coadă:** etapa fanului se ține în
    `sessionStorage`. Motorul repornește de la t=0 la reîncărcare, deci
    reperul de admiși se reașază, dar etapa și poziția rămân ale tale. Starea
    e per filă de browser, nu per cont: nu există conturi în prototip.
30. **Stocul rutei de inventar e separat** de stocul simulării, deci un fan
    poate plăti și după ce simularea a epuizat stocul. Cu un Redis comun ar fi
    același contor; aici sunt două, iar asta e limita implementării în
    memorie.
31. **Așezarea în coadă (înlocuiește presupunerea 24).** La „Cumpără bilet",
    dacă motorul nu rulează sau dacă valul s-a scurs și coada e mai subțire
    decât 10 secunde de admisie, on-sale-ul se redeschide de la t=0; altfel
    fanul intră în coada care există deja. Poziția nu e inventată: se
    latch-uiește din coada motorului (`queueLength`) odată cu reperul de
    admiși, deci scăderea e exact ritmul admisiei, nu o animație paralelă.
    Pe un val proaspăt așteptăm 10 secunde de eveniment ca în coadă să fie
    oameni, apoi se face așezarea.
32. **Plafonul de 20 de secunde.** Viteza simulării se alege la așezare astfel
    încât drumul până la zero să intre sub ~17 secunde de ceas, la capacitatea
    configurată, cu o zecimală (1.3x, 9.4x): pe cozi mici, viteza întreagă ar
    sări de la 22 la 11 secunde. Consecința e că selectorul de viteză din
    consolă poate arăta o valoare care nu e printre cele trei butoane cât timp
    fanul e în coadă.
33. **„În fața ta" e poziția fanului**, nu coada globală. Numărul total din
    sală a rămas pe pagină, dar ca linie explicată: crește cât timp mai sosesc
    oameni, fără să schimbe poziția ta.

34. **`.npmrc` cu `legacy-peer-deps=true`.** `@vercel/analytics` declară un
    peer opțional de `@sveltejs/vite-plugin-svelte`, care cere vite 8, în timp
    ce vitest ține proiectul pe vite 7. Fără fișierul ăsta instalarea cade cu
    ERESOLVE — și ar cădea și build-ul de pe Vercel, care rulează `npm install`
    cu aceleași reguli.
