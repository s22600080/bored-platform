'use client';

import { useEffect, useRef, useState } from 'react';
import { fx, vibrate } from '@/lib/feedback';

export type MascotMood = 'bored' | 'ok' | 'happy';

const LINES = [
  '오잉?',
  '간지러워!',
  '심심하면 저 랜덤 버튼!',
  '나는 안 심심해. 심심한 건 너~',
  '톡!',
  '1분만 놀다 가!',
];

/**
 * BORED? 마스코트 "물음표 씨".
 * - 눈이 마우스(손가락) 쪽을 따라본다
 * - 심심함 지수에 따라 표정이 바뀐다
 * - 콕 찌르면 찌그러지며 한마디 한다
 */
export default function Mascot({ mood }: { mood: MascotMood }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const [line, setLine] = useState<string | null>(null);
  const [squish, setSquish] = useState(false);

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      const svg = svgRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      const dx = event.clientX - (rect.left + rect.width / 2);
      const dy = event.clientY - (rect.top + rect.height / 2);
      const dist = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, dist / 180);
      svg.style.setProperty('--px', String((dx / dist) * 5 * k));
      svg.style.setProperty('--py', String((dy / dist) * 4 * k));
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const poke = () => {
    setSquish(true);
    setLine(LINES[Math.floor(Math.random() * LINES.length)]);
    fx.boing();
    vibrate([10, 30, 10]);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setLine(null), 2200);
  };

  const pupil = {
    transform: 'translate(calc(var(--px, 0) * 1px), calc(var(--py, 0) * 1px))',
  } as const;

  return (
    <div className="relative flex w-44 flex-col items-center pt-10">
      {/* 은은한 후광 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-14 h-32 w-32 rounded-full bg-[#ede8ff] border-2 border-ink"
      />

      {line && (
        <div
          role="status"
          className="animate-card-in absolute top-0 left-1/2 z-10 w-max max-w-[12.5rem] -translate-x-1/2 rounded-2xl border-2 border-ink bg-paper px-3.5 py-1.5 text-center text-xs font-bold text-ink shadow-[3px_3px_0_#211d25]"
        >
          {line}
          <span
            aria-hidden="true"
            className="absolute -bottom-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 bg-paper"
          />
        </div>
      )}

      <button
        type="button"
        data-nofx
        onClick={poke}
        aria-label="마스코트 물음표 씨를 콕 찔러보기"
        className="group relative rounded-3xl focus-visible:outline-offset-4"
      >
        <div
          className={squish ? 'mascot-squish' : ''}
          onAnimationEnd={() => setSquish(false)}
        >
          <svg
            ref={svgRef}
            viewBox="0 0 160 176"
            className="mascot-bob h-40 w-40 drop-shadow-[3px_3px_0_#211d25] transition-transform group-hover:scale-[1.03]"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="mascot-body" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#dcfa78" />
                <stop offset="55%" stopColor="#dcfa78" />
                <stop offset="100%" stopColor="#dcfa78" />
              </linearGradient>
              <linearGradient id="mascot-q" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#875de0" />
                <stop offset="100%" stopColor="#875de0" />
              </linearGradient>
            </defs>

            <ellipse cx="80" cy="166" rx="44" ry="6.5" fill="rgba(0,0,0,0.42)" />

            {/* 떠 있는 물음표 */}
            <text
              x="80"
              y="35"
              textAnchor="middle"
              fontSize="36"
              fill="url(#mascot-q)"
              stroke="#211d25"
              strokeWidth="3.5"
              paintOrder="stroke"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              ?
            </text>

            {/* 입체 그림자 바디 */}
            <rect
              x="25"
              y="52"
              width="116"
              height="104"
              rx="42"
              fill="#211d25"
              stroke="#211d25"
              strokeWidth="3.5"
            />
            {/* 메인 바디 */}
            <rect
              x="22"
              y="45"
              width="116"
              height="104"
              rx="42"
              fill="url(#mascot-body)"
              stroke="#211d25"
              strokeWidth="3.5"
            />
            {/* 상단 광택 하이라이트 */}
            <path
              d="M46 58q34-8 68 0"
              fill="none"
              stroke="rgba(255,255,255,0.55)"
              strokeWidth="5"
              strokeLinecap="round"
            />

            {/* 볼터치 */}
            <ellipse cx="45" cy="108" rx="8.5" ry="6" fill="#fb7185" opacity="0.52" />
            <ellipse cx="115" cy="108" rx="8.5" ry="6" fill="#fb7185" opacity="0.52" />

            {/* 눈 */}
            <g className="mascot-eye">
              <circle cx="58" cy="89" r="14" fill="#fff" stroke="#211d25" strokeWidth="3" />
              <circle cx="102" cy="89" r="14" fill="#fff" stroke="#211d25" strokeWidth="3" />
              <g style={pupil}>
                <circle cx="58" cy="89" r="6" fill="#211d25" />
                <circle cx="56" cy="86.5" r="2" fill="#fff" />
                <circle cx="102" cy="89" r="6" fill="#211d25" />
                <circle cx="100" cy="86.5" r="2" fill="#fff" />
              </g>
            </g>

            {mood === 'bored' && (
              <>
                {/* 졸린 눈꺼풀 */}
                <path
                  d="M43 89a15 15 0 0 1 30 0z"
                  fill="#dcfa78"
                  stroke="#211d25"
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
                <path
                  d="M87 89a15 15 0 0 1 30 0z"
                  fill="#dcfa78"
                  stroke="#211d25"
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
              </>
            )}

            {/* 입 */}
            {mood === 'bored' && (
              <path
                d="M67 125h26"
                stroke="#211d25"
                strokeWidth="4"
                strokeLinecap="round"
                fill="none"
              />
            )}
            {mood === 'ok' && (
              <path
                d="M62 121q18 12 36 0"
                stroke="#211d25"
                strokeWidth="4"
                strokeLinecap="round"
                fill="none"
              />
            )}
            {mood === 'happy' && (
              <>
                <path
                  d="M60 117q20 28 40 0z"
                  fill="#211d25"
                  stroke="#211d25"
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
                <path d="M70 129q10 6 20 0q-10-6-20 0z" fill="#fb7185" />
              </>
            )}
          </svg>
        </div>
      </button>
    </div>
  );
}
