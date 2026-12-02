const BOXES = [
  {
    x: 20,
    y: 20,
    title: "Pagină statică pe CDN",
    detail: "zero randare la cerere",
    fill: "#b8dcf0",
  },
  {
    x: 330,
    y: 20,
    title: "Token de sesiune",
    detail: "emis înainte de ora H, semnat HMAC",
    fill: "#ffc2dd",
  },
  {
    x: 640,
    y: 20,
    title: "Scoring anti-bot",
    detail: "shadow queue, fără eroare pentru bot",
    fill: "#b8dcf0",
  },
  {
    x: 20,
    y: 170,
    title: "Sală de așteptare",
    detail: "FIFO pe bucket-uri de o secundă",
    fill: "#ffc2dd",
  },
  {
    x: 330,
    y: 170,
    title: "Admisie în ritm",
    detail: "min(capacitate, cerere) pe secundă",
    fill: "#b8dcf0",
  },
  {
    x: 640,
    y: 170,
    title: "Stoc: decrement atomic",
    detail: "rezervare cu TTL, revine în vânzare",
    fill: "#ffc2dd",
  },
  {
    x: 20,
    y: 320,
    title: "Coadă de comenzi",
    detail: "scrieri serializate, fără curse",
    fill: "#b8dcf0",
  },
  {
    x: 330,
    y: 320,
    title: "Plată idempotentă",
    detail: "Idempotency-Key, retry cu backoff",
    fill: "#ffc2dd",
  },
  {
    x: 640,
    y: 320,
    title: "Bilet emis",
    detail: "validare offline la poartă",
    fill: "#b8dcf0",
  },
];

const AI = [
  "fraudă și boți la lansare",
  "suport pe întrebările repetitive",
  "preț dinamic după ce există istoric",
  "anomalii pe fluxul de comenzi",
];

/** Diagrama de arhitectură: SVG inline, scris de mână, fără librărie. */
export function Architecture() {
  return (
    <svg
      viewBox="0 0 960 620"
      className="h-auto w-full"
      role="img"
      aria-label="Fluxul unui on-sale: pagină statică pe CDN, token de sesiune semnat, scoring anti-bot, sală de așteptare, admisie în ritm, stoc cu decrement atomic și TTL, coadă de comenzi, plată idempotentă, bilet emis cu validare offline, plus un strat de AI"
    >
      <defs>
        <marker
          id="arrow"
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#1d1247" />
        </marker>
      </defs>

      {BOXES.map((box, index) => (
        <g key={box.title}>
          <rect
            x={box.x}
            y={box.y}
            width={300}
            height={96}
            rx={18}
            fill={box.fill}
            stroke="#1d1247"
            strokeWidth={1.5}
          />
          <circle cx={box.x + 26} cy={box.y + 26} r={13} fill="#1d1247" />
          <text
            x={box.x + 26}
            y={box.y + 31}
            textAnchor="middle"
            fill="#ffffff"
            fontSize={13}
            fontWeight={700}
            fontFamily="var(--font-mono), monospace"
          >
            {index + 1}
          </text>
          <text
            x={box.x + 48}
            y={box.y + 32}
            fill="#0e1116"
            fontSize={17}
            fontWeight={800}
            fontFamily="var(--font-display), sans-serif"
            style={{ textTransform: "uppercase", letterSpacing: "-0.02em" }}
          >
            {box.title}
          </text>
          <text
            x={box.x + 20}
            y={box.y + 66}
            fill="#1d1247"
            fontSize={13}
            fontFamily="var(--font-mono), monospace"
          >
            {box.detail}
          </text>
        </g>
      ))}

      {[0, 1].map((row) => (
        <g key={`row-${row}`}>
          <line
            x1={320}
            y1={68 + row * 150}
            x2={330}
            y2={68 + row * 150}
            stroke="#1d1247"
            strokeWidth={2}
            markerEnd="url(#arrow)"
          />
          <line
            x1={630}
            y1={68 + row * 150}
            x2={640}
            y2={68 + row * 150}
            stroke="#1d1247"
            strokeWidth={2}
            markerEnd="url(#arrow)"
          />
        </g>
      ))}
      <line
        x1={320}
        y1={368}
        x2={330}
        y2={368}
        stroke="#1d1247"
        strokeWidth={2}
        markerEnd="url(#arrow)"
      />
      <line
        x1={630}
        y1={368}
        x2={640}
        y2={368}
        stroke="#1d1247"
        strokeWidth={2}
        markerEnd="url(#arrow)"
      />

      {[0, 1].map((row) => (
        <path
          key={`elbow-${row}`}
          d={`M 790 ${116 + row * 150} V ${140 + row * 150} H 170 V ${168 + row * 150}`}
          fill="none"
          stroke="#1d1247"
          strokeWidth={2}
          strokeDasharray="5 4"
          markerEnd="url(#arrow)"
        />
      ))}

      <rect
        x={20}
        y={470}
        width={920}
        height={130}
        rx={20}
        fill="#1d1247"
      />
      <text
        x={44}
        y={506}
        fill="#ffffff"
        fontSize={17}
        fontWeight={800}
        fontFamily="var(--font-display), sans-serif"
        style={{ textTransform: "uppercase", letterSpacing: "-0.02em" }}
      >
        Banda de AI, peste tot fluxul
      </text>
      {AI.map((item, index) => (
        <g key={item}>
          <rect
            x={44 + (index % 2) * 450}
            y={524 + Math.floor(index / 2) * 34}
            width={430}
            height={26}
            rx={13}
            fill="#ff2e93"
            opacity={0.18}
          />
          <text
            x={60 + (index % 2) * 450}
            y={542 + Math.floor(index / 2) * 34}
            fill="#ffc2dd"
            fontSize={13}
            fontFamily="var(--font-mono), monospace"
          >
            {item}
          </text>
        </g>
      ))}
    </svg>
  );
}
