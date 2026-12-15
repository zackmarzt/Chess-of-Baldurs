import { memo } from "react";

// Gravura em três planos. As posições são fixas para não mudar a paisagem ao viajar.
const relief = Array.from({ length: 225 }, (_, i) => {
  const x = (i * 487 + 43 + ((i * i) % 109)) % 1400;
  const y = (i * 229 + 29 + ((i * i) % 83)) % 1080;
  const scale = 0.55 + ((i * 73) % 100) / 120;
  const peak = y < 210 || (x < 425 && y < 512) || (x > 1110 && y < 430);
  if (!peak && y < 675 && x > 790) return null;
  if (Math.hypot(x - 1100, y - 920) < 136) return null;
  return (
    <use key={i} href={peak ? "#peak" : "#pine"} transform={`translate(${x} ${y}) scale(${scale})`} />
  );
});

function Fortress({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d="M-111 0l32-22 18-9 31-14 68-1 49 31 26 15z" fill="#2a2018" />
      {[-58, 45, -31, 18, 0].map((offset, i) => (
        <use
          key={i}
          href="#tower"
          transform={`translate(${offset} ${-14 - i * 4}) scale(${0.58 + i * 0.11})`}
        />
      ))}
      <path
        fill="#211811"
        stroke="#b3874e"
        d="M-68-8v-34h9v7h10v-7h10v7h10v-7h10v7h10v-7H1v7h10v-7h10v7h10v-7h10v7h10v-7h10v34z"
      />
      <path fill="#bd7840" d="M-11-8v-10q0-7 8-11 8 4 8 11v10z" />
    </g>
  );
}

export const Atlas = memo(function Atlas() {
  const river =
    "M1395 325 C1210 411 1310 575 1130 575 S983 677 870 701 S718 670 660 724 S740 870 400 932 S170 1035 -30 1030";
  return (
    <svg viewBox="0 0 1400 1080" aria-hidden="true" className="atlas-art">
      <defs>
        <radialGradient id="vellum" cx=".51" cy=".57" r=".69">
          <stop stopColor="#e1b975" />
          <stop offset=".64" stopColor="#b88c50" />
          <stop offset="1" stopColor="#58341f" />
        </radialGradient>
        <radialGradient id="fen">
          <stop stopColor="#454035" />
          <stop offset="1" stopColor="#44513c" stopOpacity="0" />
        </radialGradient>
        <pattern
          id="etch"
          width="5"
          height="5"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(28)"
        >
          <path stroke="#352211" strokeWidth=".85" d="M0 0V5" />
        </pattern>
        <pattern id="water" width="52" height="21" patternUnits="userSpaceOnUse">
          <path d="M2 10q6 4 12 0t12 0t12 0" fill="none" stroke="#43301e" strokeWidth="1.4" />
        </pattern>
        <filter id="paper">
          <feTurbulence type="fractalNoise" baseFrequency=".36" numOctaves="3" stitchTiles="stitch" />
        </filter>
        <pattern id="grain" width="128" height="128" patternUnits="userSpaceOnUse">
          <rect width="128" height="128" filter="url(#paper)" />
        </pattern>
        <g id="peak" stroke="#392a1c" strokeLinejoin="round">
          <path d="M-54 0l16-19 7 1 16-25 5 2 11-19 15 23 7-1L49 0" fill="#b48b54" strokeWidth="2" />
          <path d="M1-60l4 23-4 8 15 21-4-20 15 20-9-22L45-1" fill="url(#etch)" />
          <path d="M-20-32l12-6 8-19 9 17-10-6-5 10-6-1z" fill="#f0ce8d" stroke="none" />
          <path d="M-41 2l12-13-5 10m13-13 14-17-8 15m7 8 7-11m-27 23h29" fill="none" />
        </g>
        <g id="pine" stroke="#382b17" strokeLinejoin="round">
          <path
            d="M0-55l-11 22 6-2-12 17 10-3-14 16 19-4v9h5v-9l16 3L7-22l9 3L6-35l5 2z"
            fill="#424027"
            strokeWidth="1.6"
          />
          <path d="M0-50l-7 13 7-4-10 16 10-5-13 17 11-5" stroke="#b79a5a" fill="none" />
          <path d="M-18 1h29m-20 4H3" />
        </g>
        <g id="tower" stroke="#301b13" strokeWidth="2">
          <path d="M-13 0v-80h26V0" fill="#775033" />
          <path d="M-18-76L0-131l18 55zM0-131v-19l22 6-22 3M1-76h12V0H1z" fill="#281d15" />
          <path d="M-7-64v11m12-11v11m-12 10v11" stroke="#ffc567" strokeWidth="4" />
        </g>
      </defs>
      <rect width="1400" height="1080" fill="url(#vellum)" />
      <ellipse cx="1150" cy="610" rx="415" ry="280" fill="url(#fen)" />
      <ellipse cx="1160" cy="600" rx="314" ry="155" fill="url(#water)" opacity=".6" />
      <ellipse cx="420" cy="850" rx="430" ry="270" fill="url(#fen)" opacity=".64" />
      <g opacity=".28" stroke="#594427" fill="none">
        {Array.from({ length: 12 }, (_, i) => (
          <path
            key={i}
            transform={`translate(0 ${i * 8})`}
            d="M-40 535Q151 628 301 544T605 510T901 413T1445 330"
          />
        ))}
      </g>
      <g opacity=".79">{relief}</g>
      <g fill="none">
        <path d={river} stroke="#372c1b" strokeWidth="32" />
        <path d={river} stroke="#b8a369" strokeWidth="28" />
        <path d={river} stroke="#354438" strokeWidth="22" />
        <path d={river} stroke="#b1b67c" strokeDasharray="16 10 3 9" />
      </g>
      <Fortress x={835} y={189} />
      <Fortress x={1094} y={405} scale={0.87} />
      <Fortress x={404} y={435} scale={0.66} />
      <g transform="translate(1100 900)" stroke="#362616" fill="none">
        {[56, 73, 78].map((r) => (
          <circle key={r} r={r} />
        ))}
        {Array.from({ length: 8 }, (_, i) => (
          <g key={i} transform={`rotate(${i * 45}) scale(${i % 2 ? 0.64 : 1})`}>
            <path d="M-13-13L0-96 13-13 0 0z" fill="#dbb578" />
            <path d="M0-96L13-13 0 0z" fill="#392713" />
          </g>
        ))}
        <text y="-103" textAnchor="middle" fontSize="21" fill="#362616">
          N
        </text>
      </g>
      <rect
        width="1400"
        height="1080"
        fill="url(#grain)"
        opacity=".29"
        style={{ mixBlendMode: "multiply" }}
      />
      <rect x="10" y="10" width="1380" height="1060" stroke="#402919" strokeWidth="5" fill="none" />
      <rect x="17" y="17" width="1366" height="1046" stroke="#402919" fill="none" />
    </svg>
  );
});
