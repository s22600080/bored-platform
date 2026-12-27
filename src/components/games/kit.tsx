'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { readGame, writeGame } from '@/lib/gameStore';
import { arrowKey } from '@/lib/keys';

/* ----------------------------- 무작위 ----------------------------- */
export const rnd = (n: number) => Math.floor(Math.random() * n);
export const pick = <T,>(list: readonly T[]): T => list[rnd(list.length)];
export function shuffle<T>(list: readonly T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = rnd(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
/** 날짜처럼 같은 글자를 넣으면 늘 같은 수열이 나오는 난수 */
export function seeded(text: string) {
  let s = 2166136261;
  for (const ch of text) s = Math.imul(s ^ ch.charCodeAt(0), 16777619);
  return () => {
    s = Math.imul(s ^ (s >>> 15), 2246822507) + 0x6d2b79f5;
    const t = (s ^ (s >>> 13)) >>> 0;
    return t / 4294967296;
  };
}
export const nowMs = () => Date.now();

/* ----------------------------- 화면 틀 ----------------------------- */
export function Shell({
  title,
  hint,
  stats,
  children,
}: {
  title: string;
  hint?: React.ReactNode;
  stats?: (string | false | null | undefined)[];
  children: React.ReactNode;
}) {
  const shown = (stats ?? []).filter(Boolean) as string[];
  return (
    <section className="pop arcade-shell mx-auto min-w-0 max-w-2xl space-y-5 rounded-3xl p-4 text-ink sm:p-6">
      <header className="space-y-2.5 border-b-2 border-ink pb-4">
        <p className="font-mono text-xs font-bold tracking-widest text-[#5935ad]" aria-hidden="true">BORED? / FREE PLAY</p>
        <h2 className="text-lg font-extrabold text-ink sm:text-xl">{title}</h2>
        {hint && <p className="text-sm leading-relaxed text-[#514759]">{hint}</p>}
        {shown.length > 0 && (
          <div className="flex flex-wrap gap-2 text-xs">
            {shown.map((s) => (
              <span key={s} className="rounded-full border-2 border-ink bg-[#ede8ff] px-3 py-1.5 font-mono font-bold text-ink">
                {s}
              </span>
            ))}
          </div>
        )}
      </header>
      <div className="arcade-playfield min-w-0 space-y-5 rounded-2xl border-2 border-ink bg-[#1b1623] p-3 text-slate-100 sm:p-4">
        {children}
      </div>
    </section>
  );
}

const KINDS = {
  main: 'pop-btn bg-limepop text-ink hover:bg-[#e6ff9f] font-bold',
  act: 'pop-btn bg-[#ede8ff] text-ink hover:bg-[#dfd0ff] font-bold',
  sub: 'border-2 border-ink bg-paper text-ink shadow-[3px_3px_0_#211d25] hover:bg-[#ede8ff] font-semibold',
  on: 'border-2 border-ink bg-limepop text-ink shadow-[3px_3px_0_#211d25] font-bold',
};
export function Btn({
  kind = 'sub',
  className = '',
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { kind?: keyof typeof KINDS }) {
  return (
    <button
      type="button"
      className={`min-h-11 min-w-0 max-w-full rounded-2xl px-4 py-2 text-sm transition disabled:cursor-not-allowed disabled:opacity-40 ${KINDS[kind]} ${className}`}
      {...rest}
    />
  );
}
export function Row({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`flex flex-wrap items-center gap-2 ${className}`}>{children}</div>;
}
export function Box({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`min-w-0 rounded-2xl border-2 border-ink bg-[#332943] p-4 text-sm leading-relaxed text-paper ${className}`}>{children}</div>;
}
/** 결과·안내 문구: 바뀌면 화면낭독기가 읽는다 */
export function Say({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <p role="status" className={`min-h-6 text-center text-sm font-semibold text-limepop ${className}`}>
      {children}
    </p>
  );
}
export const field =
  'min-h-11 min-w-0 w-full rounded-2xl border-2 border-ink bg-paper px-3.5 py-2 text-base text-ink [color-scheme:light] placeholder:text-[#514759] focus-visible:outline-2 focus-visible:outline-[#dcfa78]';

export function Bar({ value, max = 100, label, color = 'var(--c)' }: { value: number; max?: number; label: string; color?: string }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs text-slate-300">
        <span>{label}</span>
        <span className="font-mono">{Math.round(value).toLocaleString('ko-KR')}</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full border border-white/[0.06] bg-slate-950">
        <div className="h-full rounded-full transition-[width] duration-300" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  );
}

/* ----------------------------- 저장 ----------------------------- */
export function useSaved<T>(key: string, initial: T): [T, (next: T | ((p: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => readGame(key, initial));
  const latest = useRef(value);
  const set = useCallback(
    (next: T | ((p: T) => T)) => {
      latest.current = typeof next === 'function' ? (next as (p: T) => T)(latest.current) : next;
      writeGame(key, latest.current);
      setValue(latest.current);
    },
    [key]
  );
  // 다른 탭에서 바꾼 값을 받아, 오래된 값으로 덮어쓰지 않게 한다
  const base = useRef(initial);
  useEffect(() => {
    const on = (e: StorageEvent) => {
      if (e.key !== null && !e.key.endsWith(`:${key}`)) return;
      latest.current = readGame(key, base.current);
      setValue(latest.current);
    };
    window.addEventListener('storage', on);
    return () => window.removeEventListener('storage', on);
  }, [key]);
  return [value, set];
}

/** 최고 기록. lower면 작을수록 좋은 기록이다. 새 기록이면 true를 돌려준다. */
export function useBest(slug: string, lower = false): [number | null, (n: number) => boolean] {
  const [best, setBest] = useSaved<number | null>(`best:${slug}`, null);
  const submit = useCallback(
    (n: number) => {
      const old = readGame<number | null>(`best:${slug}`, null);
      const better = typeof old !== 'number' || (lower ? n < old : n > old);
      if (better) setBest(n);
      return better;
    },
    [slug, lower, setBest]
  );
  return [typeof best === 'number' ? best : null, submit];
}

/* ----------------------------- 시간 ----------------------------- */
export function useTick(fn: () => void, ms: number | null) {
  const ref = useRef(fn);
  useEffect(() => {
    ref.current = fn;
  });
  useEffect(() => {
    if (ms === null) return;
    const id = window.setInterval(() => ref.current(), ms);
    return () => window.clearInterval(id);
  }, [ms]);
}
/** 화면을 떠나면 저절로 취소되는 setTimeout */
export function useLater() {
  const ids = useRef(new Set<number>());
  useEffect(() => {
    const set = ids.current;
    return () => set.forEach((id) => window.clearTimeout(id));
  }, []);
  return useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      ids.current.delete(id);
      fn();
    }, ms);
    ids.current.add(id);
  }, []);
}

/* ----------------------------- 캔버스 ----------------------------- */
export interface Pad {
  x: number;
  y: number;
  over: boolean;
  down: boolean;
  /** 이번 프레임에 새로 눌렸는가 */
  hit: boolean;
  keys: Set<string>;
}
const GAME_KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '];

/** 매 프레임 frame을 부르는 그림판. 좌표는 w×h 기준이라 화면 크기와 상관없다. */
export function Stage({
  w,
  h,
  label,
  frame,
  className = '',
}: {
  w: number;
  h: number;
  label: string;
  frame: (g: CanvasRenderingContext2D, dt: number, pad: Pad) => void;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const fn = useRef(frame);
  useEffect(() => {
    fn.current = frame;
  });
  useEffect(() => {
    const el = ref.current;
    const g = el?.getContext('2d');
    if (!el || !g) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    el.width = w * ratio;
    el.height = h * ratio;
    const pad: Pad = { x: w / 2, y: h / 2, over: false, down: false, hit: false, keys: new Set() };
    const at = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      pad.x = ((e.clientX - r.left) / r.width) * w;
      pad.y = ((e.clientY - r.top) / r.height) * h;
      pad.over = true;
    };
    const down = (e: PointerEvent) => {
      at(e);
      pad.down = true;
      pad.hit = true;
      el.focus({ preventScroll: true });
      el.setPointerCapture?.(e.pointerId);
    };
    const up = () => {
      pad.down = false;
    };
    const out = () => {
      pad.over = false;
    };
    const kd = (e: KeyboardEvent) => {
      if (GAME_KEYS.includes(e.key)) e.preventDefault();
      if (!e.repeat && e.key === ' ') pad.hit = true;
      pad.keys.add(e.key);
      pad.keys.add(arrowKey(e)); // 원래 글자도 남겨 둔다(리듬 게임의 A·S·D)
    };
    const ku = (e: KeyboardEvent) => {
      pad.keys.delete(e.key);
      pad.keys.delete(arrowKey(e));
    };
    const blur = () => {
      pad.keys.clear();
      pad.down = false;
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', at);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('pointerleave', out);
    el.addEventListener('keydown', kd);
    el.addEventListener('keyup', ku);
    el.addEventListener('blur', blur);
    // 키를 누른 채 다른 창으로 가면 떼는 소식이 오지 않는다
    window.addEventListener('blur', blur);
    document.addEventListener('visibilitychange', blur);
    let last = performance.now();
    let id = 0;
    const loop = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      fn.current(g, dt, pad);
      pad.hit = false;
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(id);
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', at);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.removeEventListener('pointerleave', out);
      el.removeEventListener('keydown', kd);
      el.removeEventListener('keyup', ku);
      el.removeEventListener('blur', blur);
      window.removeEventListener('blur', blur);
      document.removeEventListener('visibilitychange', blur);
    };
  }, [w, h]);
  return (
    <canvas
      ref={ref}
      tabIndex={0}
      role="img"
      aria-label={label}
      data-stage
      className={`mx-auto block max-w-full w-full touch-none rounded-2xl border-2 border-ink bg-slate-950 shadow-[3px_3px_0_#211d25] ${className}`}
      style={{ aspectRatio: `${w} / ${h}`, maxWidth: w * 1.4 }}
    />
  );
}
export function circle(g: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
  g.fill();
}

export { saveUrl as download } from '@/lib/app';
