export function ArcadeArt() {
  return (
    <svg viewBox="0 0 460 365" className="h-auto w-full" aria-hidden="true">
      <defs>
        <pattern id="tiles" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M20 0H0v20" fill="none" stroke="#ded2ff" strokeOpacity=".2" />
        </pattern>
        <pattern id="screen-lines" width="5" height="7" patternUnits="userSpaceOnUse">
          <path d="M0 1h5" stroke="#cfff57" strokeOpacity=".13" />
        </pattern>
      </defs>
      <path d="M0 0h460v365H0z" fill="url(#tiles)" />
      <ellipse
        cx="240"
        cy="183"
        rx="174"
        ry="110"
        fill="none"
        stroke="#e9ddff"
        strokeDasharray="6 7"
        strokeWidth="1.5"
        transform="rotate(-25 240 183)"
      />
      <g transform="translate(89 55) rotate(-9 145 124)" stroke="#1c1923" strokeWidth="4" strokeLinejoin="round">
        <rect x="14" y="19" width="286" height="249" rx="28" fill="#1c1923" />
        <rect x="3" y="6" width="286" height="249" rx="28" fill="#fff8df" />
        <path d="M288 202v25a28 28 0 0 1-28 28H31a28 28 0 0 1-28-28v-25" fill="#e6d8ff" />
        <rect x="24" y="28" width="244" height="153" rx="17" fill="#a387ee" />
        <rect x="40" y="42" width="212" height="124" rx="9" fill="#272432" />
        <rect x="43" y="45" width="206" height="118" rx="6" fill="url(#screen-lines)" stroke="none" />
        <path
          d="M123 71h48v9h12v12h10v43h-11v-9h-12v9h-11v-9h-19v9h-12v-9h-12v9h-11V92h9V80h9z"
          fill="#d5fd63"
          stroke="none"
        />
        <path d="M126 96h12v16h-12zm32 0h12v16h-12z" fill="#272432" stroke="none" />
        <path d="M65 100h13m-6-6v12m139 24h15m-7-7v14" fill="none" stroke="#d5fd63" strokeWidth="2" />
        <path d="M54 195h18v13h13v17H72v13H54v-13H41v-17h13z" fill="#292530" strokeWidth="2" />
        <path d="M109 224h27m7 0h12" strokeWidth="4" strokeLinecap="round" />
        <circle cx="211" cy="219" r="13" fill="#ff9f93" strokeWidth="3" />
        <circle cx="244" cy="208" r="13" fill="#d5fd63" strokeWidth="3" />
        <path d="M216 53h16m-16 6h16" stroke="#a387ee" strokeWidth="2" />
      </g>
      <g stroke="#1c1923" strokeWidth="2.5" strokeLinejoin="round">
        <path d="M72 50l6 17 18 6-18 6-6 17-6-17-18-6 18-6z" fill="#d5fd63" />
        <path d="M395 83l5 13 13 5-13 5-5 13-5-13-13-5 13-5z" fill="#fff8df" />
        <path d="M52 250l4 11 12 4-12 4-4 12-4-12-12-4 12-4z" fill="#ffa99b" />
      </g>
      <g transform="translate(316 264) rotate(9)" fill="#d5fd63" stroke="#1c1923" strokeWidth="2.5">
        <rect x="3" y="4" width="103" height="34" rx="5" fill="#1c1923" />
        <rect width="103" height="34" rx="5" />
        <text
          x="51.5"
          y="22.5"
          textAnchor="middle"
          fill="#1c1923"
          stroke="none"
          fontFamily="monospace"
          fontSize="14"
          fontWeight="bold"
        >
          PLAY MODE
        </text>
      </g>
    </svg>
  );
}

export function GameArt({ variant }: { variant: number }) {
  const ink = '#211d25';
  return (
    <svg viewBox="0 0 250 120" className="h-full w-full" aria-hidden="true">
      <path d="M29 93h192M29 31h192M58 14v92m135-92v92" stroke={ink} strokeOpacity=".15" strokeDasharray="3 5" />
      <g stroke={ink} strokeWidth="2.7" strokeLinejoin="round" strokeLinecap="round">
        {variant === 0 ? (
          <>
            <path d="m138 15-45 48h28l-10 44 48-54h-30z" fill={ink} transform="translate(5 5)" />
            <path d="m138 15-45 48h28l-10 44 48-54h-30z" fill="#faffdc" />
            <path d="M72 45h15m-7.5-7.5v15M172 78h15m-7.5-7.5v15" fill="none" />
          </>
        ) : variant === 1 ? (
          <>
            <path d="M68 87h114M84 105h84" fill="none" />
            <path d="M84 86c3-26 19-43 41-43s38 17 41 43z" fill={ink} transform="translate(4 4)" />
            <path d="M84 86c3-26 19-43 41-43s38 17 41 43z" fill="#a57554" />
            <circle cx="125" cy="52" r="27" fill="#fff5db" />
            <path d="M113 49v4m24-4v4m-18 8q6 6 12 0M85 24h14m-7-7v14m65 0 10-10m-2 22 12-3" fill="none" />
          </>
        ) : (
          <>
            <g transform="rotate(-12 125 58)">
              <rect x="92" y="24" width="72" height="72" rx="18" fill={ink} />
              <rect x="87" y="19" width="72" height="72" rx="18" fill="#fff7e1" />
              {[[-13, -13], [13, -13], [0, 0], [-13, 13], [13, 13]].map(([x, y]) => (
                <circle key={`${x},${y}`} cx={123 + x} cy={55 + y} r="5" fill="#a485e8" />
              ))}
            </g>
            <path d="M65 68h13m-6.5-6.5v13M176 42h16m-8-8v16" fill="none" />
          </>
        )}
      </g>
    </svg>
  );
}
