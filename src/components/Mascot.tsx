'use client';

import { useEffect, useRef, useState } from 'react';
import { fx, vibrate } from '@/lib/feedback';

export type MascotMood = 'bored' | 'ok' | 'happy';

const LINES = [
  '오잉?',
  '간지러워!',
  '심심하면 저 노란 버튼!',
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
    <div className="relative flex w-40 flex-col items-center pt-9">
      {line && (
        <div
          role="status"
          className="absolute top-0 left-1/2 z-10 w-max max-w-[11rem] -translate-x-1/2 rounded-xl border-2 border-slate-950 bg-white px-3 py-1.5 text-center text-xs font-bold text-slate-950 shadow-[2px_2px_0_0_#ff6b9d]"
        >
          {line}
        </div>
      )}
      <button
        type="button"
        data-nofx
        onClick={poke}
        aria-label="마스코트 물음표 씨를 콕 찔러보기"
        className="rounded-3xl"
      >
        <div
          className={squish ? 'mascot-squish' : ''}
          onAnimationEnd={() => setSquish(false)}
        >
          <svg
            ref={svgRef}
            viewBox="0 0 160 172"
            className="mascot-bob h-40 w-40"
            aria-hidden="true"
          >
            <ellipse cx="80" cy="162" rx="44" ry="7" fill="rgba(0,0,0,0.35)" />
            {/* 떠 있는 물음표 */}
            <text
              x="80"
              y="34"
              textAnchor="middle"
              fontSize="38"
              fill="#ff6b9d"
              stroke="#0f0c24"
              strokeWidth="3"
              paintOrder="stroke"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              ?
            </text>
            {/* 몸 */}
            <rect x="28" y="50" width="116" height="106" rx="44" fill="#ff6b9d" stroke="#0f0c24" strokeWidth="4" />
            <rect x="22" y="44" width="116" height="106" rx="44" fill="#ffd23f" stroke="#0f0c24" strokeWidth="4" />
            <circle cx="46" cy="106" r="8" fill="#ff6b9d" opacity="0.55" />
            <circle cx="114" cy="106" r="8" fill="#ff6b9d" opacity="0.55" />
            {/* 눈 */}
            <g className="mascot-eye">
              <circle cx="58" cy="88" r="14" fill="#fff" stroke="#0f0c24" strokeWidth="3" />
              <circle cx="102" cy="88" r="14" fill="#fff" stroke="#0f0c24" strokeWidth="3" />
              <circle cx="58" cy="88" r="6" fill="#0f0c24" style={pupil} />
              <circle cx="102" cy="88" r="6" fill="#0f0c24" style={pupil} />
            </g>
            {mood === 'bored' && (
              <>
                {/* 졸린 눈꺼풀 */}
                <path d="M43 88a15 15 0 0 1 30 0z" fill="#ffd23f" stroke="#0f0c24" strokeWidth="3" strokeLinejoin="round" />
                <path d="M87 88a15 15 0 0 1 30 0z" fill="#ffd23f" stroke="#0f0c24" strokeWidth="3" strokeLinejoin="round" />
              </>
            )}
            {/* 입 */}
            {mood === 'bored' && (
              <path d="M66 126h28" stroke="#0f0c24" strokeWidth="4" strokeLinecap="round" fill="none" />
            )}
            {mood === 'ok' && (
              <path d="M62 122q18 12 36 0" stroke="#0f0c24" strokeWidth="4" strokeLinecap="round" fill="none" />
            )}
            {mood === 'happy' && (
              <>
                <path d="M60 118q20 28 40 0z" fill="#0f0c24" stroke="#0f0c24" strokeWidth="3" strokeLinejoin="round" />
                <path d="M70 130q10 6 20 0q-10-6-20 0z" fill="#ff6b9d" />
              </>
            )}
          </svg>
        </div>
      </button>
    </div>
  );
}
