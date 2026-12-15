// Cenários vetoriais locais para as conversas e o mapa de cada povoado.
export function Skyline({ area }: { area: string }) {
  const camp = area === "inicio" || area === "corvo";
  return (
    <svg
      className="skyline"
      viewBox="0 0 800 280"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="evening" x2="0" y2="1">
          <stop stopColor="#111422" />
          <stop
            offset=".62"
            stopColor={area === "ferreiro" ? "#ae4831" : camp ? "#366054" : "#84605b"}
          />
          <stop offset="1" stopColor="#e79b51" />
        </linearGradient>
        <radialGradient id="lantern">
          <stop stopColor="#ffcd70" />
          <stop offset="1" stopColor="#ff6d0d" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path fill="url(#evening)" d="M0 0h800v280H0z" />
      {Array.from({ length: 65 }, (_, i) => (
        <circle
          key={i}
          cx={(i * 173) % 800}
          cy={(i * i * 37) % 130}
          r={i % 3 === 0 ? 1.2 : 0.6}
          fill="#f9dfab"
        />
      ))}
      <circle cx="551" cy="84" r="82" fill="url(#lantern)" opacity=".32" />
      <circle cx="551" cy="84" r="46" fill="#f5d99d" />
      <path
        fill="#2c2630"
        d="M0 57L60 86 95 72 178 127 215 104 311 160 485 116 538 150 714 48 742 75 800 48V280H0Z"
      />
      {Array.from({ length: 55 }, (_, i) => (
        <path
          key={i}
          transform={`translate(${i * 16 - 20} ${112 + ((i * 17) % 47)}) scale(${0.6 + (i % 4) * 0.28})`}
          fill="#181c20"
          d="M0-42L-12-8-6-11-21 24-12 19-32 84H32L12 19 21 24 6-11 12-8Z"
        />
      ))}
      {!camp &&
        [118, 281, 462, 678].map((x, i) => (
          <g key={x} transform={`translate(${x} ${i === 2 ? 0 : 38 + i * 9})`}>
            <path fill="#21171b" stroke="#9d6542" d="M-23 225V85h-9L0 11 32 85h-9v140z" />
            <path stroke="#ffd17b" strokeWidth="6" d="M-9 93v18m17-18v18m0 14v10" />
            <path d="M0 18V1l27 5-27 6" fill="#822f23" stroke="#a07a55" />
          </g>
        ))}
      <path fill="#131014" d="M0 168q185 21 418 5t382 8v99H0Z" />
      {[76, 215, 378, 537, 715].map((x, i) => (
        <g key={x} transform={`translate(${x} ${i % 2 === 0 ? 20 : 0})`}>
          {camp ? (
            <path d="M-82 213L0 102 79 213Z" fill="#433022" stroke="#cc8651" />
          ) : (
            <>
              <path d="M-62 213V144H59V213Z" fill="#39201a" stroke="#ad7045" />
              <path d="M-82 149L-26 89H18L75 149Z" fill="#1b1114" stroke="#af754d" strokeWidth="2" />
              <path d="M-48 162h16v19h-16zm72 0h16v19H24z" fill="#ffbc57" />
              <path d="M-40 162v19m72-19v19m-82-9h100" stroke="#211517" strokeWidth="3" />
            </>
          )}
          <path fill="#ffab3e" d={camp ? "M-24 213L0 131 18 213Z" : "M-18 212v-35q12-32 25 0v35Z"} />
          <ellipse cy="202" rx="80" ry="69" fill="url(#lantern)" opacity=".5" />
        </g>
      ))}
      <path d="M0 254Q275 221 456 250T800 231V280H0Z" fill="#110d0d" />
      <path d="M0 264Q256 233 430 254T800 252" stroke="#82572f" fill="none" />
    </svg>
  );
}

const people: Record<string, [string, string, boolean]> = {
  Bruna: ["#963b1d", "#2c5151", false],
  Lia: ["#ab542c", "#305373", false],
  Ivo: ["#6e4220", "#4b5340", false],
  Tal: ["#a7a09b", "#4c355d", false],
  Madre: ["#bda37b", "#783e31", false],
  Orin: ["#a54b22", "#553125", true],
  Sal: ["#27202a", "#44586e", false],
};

export function Portrait({ name, src }: { name: string; src: string }) {
  const key = name.split(/[ ,]/)[0] ?? "";
  const look = people[key];
  if (!look) return <img className="vn-portrait" src={src} alt="" />;
  const [hair, coat, beard] = look;
  return (
    <svg className="vn-portrait" viewBox="0 0 240 265" aria-hidden="true">
      <path
        fill={hair}
        stroke="#211416"
        strokeWidth="5"
        d="M52 185Q10 7 111 6Q208-2 192 166L211 225H35Z"
      />
      <path fill="#a75e3b" d="M95 133h55v70H95z" />
      <path
        fill={coat}
        stroke="#160e10"
        strokeWidth="6"
        d="M0 269L22 202 85 163 122 190 155 163 219 201 240 269Z"
      />
      <path
        stroke="#ce964d"
        strokeWidth="4"
        fill="#251c1b"
        d="M46 181L111 249 83 161ZM185 183L132 249 155 161Z"
      />
      <path
        d="M64 82L28 61 66 119 166 124 213 59 170 85"
        fill="#c38355"
        stroke="#321e15"
        strokeWidth="4"
      />
      <path
        fill="#dc9861"
        stroke="#40201b"
        strokeWidth="4"
        d="M61 61Q112 10 175 62L168 127 132 163 104 158 66 118Z"
      />
      <path fill="#8a4732" d="M122 40L175 62 168 127 132 163 109 158 130 138 118 119 132 112 120 82Z" />
      <path
        fill={hair}
        stroke="#321b16"
        strokeWidth="3"
        d={
          key === "Lia" || key === "Ivo"
            ? "M47 95Q41 7 123 13Q195 8 181 92L156 47 102 78 108 54Z"
            : "M48 106Q26 5 116 14Q202-2 184 102L126 43Q99 76 48 106Z"
        }
      />
      <path
        stroke="#3c211c"
        fill="none"
        strokeWidth="5"
        d="M74 85l27 6M134 90l25-7M80 99l16 1m40 0 16-2M105 133q12 6 23-1"
      />
      <path d="M117 93L106 118H120" stroke="#82422a" fill="none" strokeWidth="3" />
      {beard && (
        <path
          d="M61 98L106 143 133 140 172 99 164 179 126 221 79 174Z"
          fill={hair}
          stroke="#502417"
          strokeWidth="4"
        />
      )}
      {key === "Tal" && (
        <g stroke="#ffde93" strokeWidth="3" fill="#f9da9422">
          <circle cx="89" cy="102" r="18" />
          <circle cx="144" cy="102" r="18" />
          <path d="M107 101h19" />
        </g>
      )}
      {key === "Madre" && (
        <path
          fill={coat}
          stroke="#d9ac62"
          strokeWidth="4"
          d="M26 185L42 47 119 3 194 41 212 179 161 65 118 41 72 71Z"
        />
      )}
      <path d="M120 187l12 18-12 19-12-19Z" fill="#eeb554" stroke="#311f1c" strokeWidth="4" />
    </svg>
  );
}

export function Backdrop({ area, place }: { area: string; place: string }) {
  const books = ["arquivo", "guilda", "correio", "tenda"].includes(place);
  const windows = ["templo", "vitrais", "torre", "espelhos"].includes(place);
  const inn = ["taverna", "cozinha", "dados", "oficina"].includes(place);
  if (!books && !windows && !inn) return <Skyline area={area} />;
  return (
    <svg
      className="skyline"
      aria-hidden="true"
      viewBox="0 0 800 300"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <radialGradient id="firelight">
          <stop stopColor="#ffba54" stopOpacity=".93" />
          <stop offset="1" stopColor="#f16817" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="glass" x2="0" y2="1">
          <stop stopColor="#284458" />
          <stop offset="1" stopColor="#d98850" />
        </linearGradient>
      </defs>
      <path d="M0 0H800V300H0Z" fill="#241211" />
      {Array.from({ length: 25 }, (_, i) => (
        <rect key={i} x={32 * i} width="30" height="300" fill={i % 3 ? "#43251a" : "#39201b"} />
      ))}
      <path
        stroke="#170d0c"
        strokeWidth="23"
        d="M0 24H800M77 0V300M712 0V300M0 190L233 0M800 190L567 0"
      />
      {[177, 400, 623].map((x, i) => (
        <g key={x} transform={`translate(${x} 0)`}>
          {windows || i === 1 ? (
            <g>
              <path
                d="M-74 235V99Q-73 57 0 16Q73 57 74 99V235Z"
                fill="url(#glass)"
                stroke="#170d0a"
                strokeWidth="14"
              />
              <path
                d="M0 24V238M-74 118H74M-72 144H72M-35 237V103L0 54L35 103V237"
                fill="none"
                stroke="#200f0e"
                strokeWidth="6"
              />
              <circle cy="130" r="23" fill="#d79845" stroke="#40231b" strokeWidth="5" />
            </g>
          ) : (
            <g>
              {[102, 171, 240].map((y, row) => (
                <g key={y} transform={`translate(0 ${y})`}>
                  <rect x="-90" y="-60" width="180" height="60" fill="#180e0a" />
                  {Array.from({ length: books ? 13 : 6 }, (_, j) => {
                    const h = 26 + ((j * 17 + row * 11) % 27);
                    const color = ["#70442a", "#384432", "#6f2a21", "#375057"][(j + row + i) % 4];
                    return (
                      <g key={j} transform={`translate(${-80 + j * (books ? 12 : 28)} 0)`}>
                        {books ? (
                          <rect y={-h} width="11" height={h} fill={color} />
                        ) : (
                          <path fill={color} d={`M0 0v-${h - 17}l7-5v-12h8v12l7 5V0Z`} />
                        )}
                        <path
                          stroke="#ba934e"
                          strokeWidth="2"
                          d={books ? "M1-6h9M1-12h9" : "M3-12h16"}
                        />
                      </g>
                    );
                  })}
                  <path d="M-97 0H97" stroke="#895633" strokeWidth="6" />
                </g>
              ))}
            </g>
          )}
        </g>
      ))}
      <path fill="#29140d" stroke="#ac6a36" strokeWidth="3" d="M0 248H800V310H0Z" />
      {[236, 564].map((x) => (
        <g key={x} transform={`translate(${x} 250)`}>
          <circle cy="-79" r="163" fill="url(#firelight)" />
          <ellipse rx="28" ry="6" fill="#a96927" />
          <path d="M-11 0v-60h22V0" fill="#fed18c" />
          <path d="M0-61Q-19-74 4-102Q15-70 0-61" fill="#fff5ba" />
        </g>
      ))}
      {place === "torre" && (
        <path
          d="M313 147Q353 115 353 64Q355 22 400 23Q445 22 447 64Q447 115 487 147Z"
          stroke="#ffc872"
          fill="#8c5831"
          strokeWidth="5"
        />
      )}
    </svg>
  );
}
