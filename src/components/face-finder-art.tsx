// Illustration of the Wedding Face Finder flow, used until a screenshot is added.

const tiles = [
  { a: "#5b3a6e", b: "#d08a6a", people: 2, match: true },
  { a: "#2d4a6b", b: "#e0a96d", people: 3, match: false },
  { a: "#6b2f4a", b: "#f0c27b", people: 1, match: false },
  { a: "#3b2a5a", b: "#b07cc6", people: 2, match: false },
  { a: "#4a2f3f", b: "#e8b88a", people: 1, match: true },
  { a: "#26405c", b: "#c98f9c", people: 2, match: true },
  { a: "#5a3a2f", b: "#f1cf8f", people: 3, match: false },
  { a: "#3d2c55", b: "#e39b7b", people: 2, match: true },
  { a: "#2f3f5f", b: "#9fb7d8", people: 1, match: false },
];

const SIZE = 96;
const GAP = 12;

function Person({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill="#fff4e6" fillOpacity="0.55">
      <circle cx="0" cy="-15" r="8" />
      <path d="M-13 14 C-13 0 -7 -5 0 -5 C7 -5 13 0 13 14 Z" />
    </g>
  );
}

export function FaceFinderArt() {
  return (
    <svg
      viewBox="0 0 800 500"
      role="img"
      aria-label="Illustration: a guest scans their face and the app shows the wedding photos they appear in"
      className="absolute inset-0 h-full w-full"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id="ff-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1b0f2c" />
          <stop offset="1" stopColor="#2e1b44" />
        </linearGradient>
        <linearGradient id="ff-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f6e3a1" />
          <stop offset="1" stopColor="#c9a646" />
        </linearGradient>
        <radialGradient id="ff-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#f6e3a1" stopOpacity="0.22" />
          <stop offset="1" stopColor="#f6e3a1" stopOpacity="0" />
        </radialGradient>
        {tiles.map((t, i) => (
          <linearGradient key={i} id={`ff-t${i}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={t.b} />
            <stop offset="1" stopColor={t.a} />
          </linearGradient>
        ))}
      </defs>

      <rect width="800" height="500" fill="url(#ff-bg)" />
      <circle cx="185" cy="225" r="170" fill="url(#ff-glow)" />

      {/* Phone: the face scan */}
      <g transform="translate(70 58)">
        <rect width="230" height="384" rx="30" fill="#140a22" stroke="#ffffff" strokeOpacity="0.12" />
        <g transform="translate(115 150)">
          <circle r="80" fill="none" stroke="#f6e3a1" strokeOpacity="0.28" strokeDasharray="3 7" />
          <circle cy="-16" r="33" fill="#3d2a57" />
          <path d="M-60 66 C-54 28 -26 18 0 18 C26 18 54 28 60 66 Z" fill="#3d2a57" />
          <path
            d="M-68 -44 v-22 h22 M68 -44 v-22 h-22 M-68 44 v22 h22 M68 44 v22 h-22"
            fill="none"
            stroke="url(#ff-gold)"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <rect x="-64" y="-3" width="128" height="2.5" rx="1.25" fill="url(#ff-gold)" />
        </g>
        <text x="115" y="282" textAnchor="middle" fill="#f8efdf" fontSize="18" fontWeight="600">
          Scan your face
        </text>
        <text x="115" y="306" textAnchor="middle" fill="#f8efdf" fillOpacity="0.62" fontSize="12.5">
          Face data stays on this device
        </text>
        <rect x="33" y="328" width="164" height="34" rx="17" fill="url(#ff-gold)" />
        <text x="115" y="350" textAnchor="middle" fill="#2a1a0e" fontSize="13.5" fontWeight="700">
          Find my photos
        </text>
      </g>

      <path
        d="M318 250 C350 250 368 250 396 250"
        fill="none"
        stroke="url(#ff-gold)"
        strokeWidth="2"
        strokeDasharray="3 7"
        strokeLinecap="round"
      />
      <circle cx="400" cy="250" r="4" fill="#f6e3a1" />

      {/* Results: the photos you appear in */}
      <g transform="translate(424 66)">
        <text x="0" y="0" fill="#f8efdf" fontSize="18" fontWeight="600">
          Photos you appear in
        </text>
        {tiles.map((t, i) => {
          const x = (i % 3) * (SIZE + GAP);
          const y = 20 + Math.floor(i / 3) * (SIZE + GAP);
          const cx = x + SIZE / 2;
          return (
            <g key={i} opacity={t.match ? 1 : 0.38}>
              <rect x={x} y={y} width={SIZE} height={SIZE} rx="14" fill={`url(#ff-t${i})`} />
              {t.people === 1 && <Person x={cx} y={y + 66} s={1.15} />}
              {t.people === 2 && (
                <>
                  <Person x={cx - 16} y={y + 66} />
                  <Person x={cx + 16} y={y + 68} />
                </>
              )}
              {t.people === 3 && (
                <>
                  <Person x={cx - 26} y={y + 68} s={0.9} />
                  <Person x={cx} y={y + 64} />
                  <Person x={cx + 26} y={y + 68} s={0.9} />
                </>
              )}
              {t.match && (
                <>
                  <rect
                    x={x - 1.5}
                    y={y - 1.5}
                    width={SIZE + 3}
                    height={SIZE + 3}
                    rx="15.5"
                    fill="none"
                    stroke="url(#ff-gold)"
                    strokeWidth="3"
                  />
                  <circle cx={x + SIZE - 14} cy={y + 14} r="10" fill="url(#ff-gold)" />
                  <path
                    d={`M${x + SIZE - 19} ${y + 14} l3.5 3.5 l6 -7`}
                    fill="none"
                    stroke="#2a1a0e"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </>
              )}
            </g>
          );
        })}
      </g>
    </svg>
  );
}
