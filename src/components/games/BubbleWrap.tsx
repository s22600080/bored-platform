'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useUserProgress } from '@/hooks/useUserProgress';
import { burstFrom, fx, vibrate } from '@/lib/feedback';

interface BubbleItem {
  id: number;
  popped: boolean;
  isGold: boolean;
}

const GRID_SIZE = 48;
const COMBO_WINDOW_MS = 1100;

function createBubbles(): BubbleItem[] {
  return Array.from({ length: GRID_SIZE }, (_, id) => ({
    id,
    popped: false,
    isGold: Math.random() < 0.1,
  }));
}

export default function BubbleWrap() {
  const [bubbles, setBubbles] = useState<BubbleItem[]>(() => createBubbles());
  const [combo, setCombo] = useState(0);
  // 누르는 즉시 반응해야 하므로, 판의 최신 상태를 ref에도 둔다
  const boardRef = useRef<BubbleItem[]>(bubbles);
  const comboRef = useRef({ count: 0, last: 0 });
  const draggingRef = useRef(false);
  const comboTimer = useRef<number | undefined>(undefined);

  // 누적 터뜨린 횟수는 브라우저에 저장되어 새로고침해도 남는다
  const { stats, addStat } = useUserProgress();
  const totalPopped = stats.bubbleTotal ?? 0;
  const goldPopped = stats.bubbleGold ?? 0;

  useEffect(() => () => window.clearTimeout(comboTimer.current), []);

  const pop = (index: number, now: number, source?: Element) => {
    const board = boardRef.current;
    const target = board[index];
    if (!target || target.popped) return;

    // 콤보: 1.1초 안에 이어서 터뜨리면 쌓이고, 음이 올라간다
    const chained = now - comboRef.current.last < COMBO_WINDOW_MS;
    const count = chained ? comboRef.current.count + 1 : 0;
    comboRef.current = { count, last: now };
    setCombo(count);
    window.clearTimeout(comboTimer.current);
    comboTimer.current = window.setTimeout(() => setCombo(0), COMBO_WINDOW_MS + 200);

    if (target.isGold) {
      fx.gold();
      vibrate([10, 20, 10, 20, 30]);
      if (source) burstFrom(source, 22);
      addStat('bubbleGold');
    } else {
      fx.pop(count);
      vibrate(10);
    }
    addStat('bubbleTotal');

    const updated = board.map((item, idx) =>
      idx === index ? { ...item, popped: true } : item
    );
    const next = updated.every((item) => item.popped) ? createBubbles() : updated;
    boardRef.current = next;
    setBubbles(next);
  };

  const refill = () => {
    const next = createBubbles();
    boardRef.current = next;
    setBubbles(next);
  };

  const indexAt = (x: number, y: number): { index: number; el: Element } | null => {
    const el = document.elementFromPoint(x, y)?.closest('[data-bubble]');
    if (!el) return null;
    return { index: Number((el as HTMLElement).dataset.bubble), el };
  };

  return (
    <section className="pop mx-auto max-w-2xl space-y-5 rounded-2xl bg-slate-900 p-6 text-slate-100">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl">뽁뽁이 무한 터뜨리기</h2>
          <p className="text-xs text-slate-300">
            꾹 누른 채 쓸어서 한꺼번에 터뜨려 보세요. 이어서 터뜨리면 콤보로 음이 올라갑니다.
          </p>
        </div>
        <button
          type="button"
          onClick={refill}
          className="rounded-xl border-2 border-slate-600 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-100 hover:bg-slate-800"
        >
          새 판 채우기
        </button>
      </header>

      <div className="flex flex-wrap items-center gap-3 rounded-xl bg-slate-950 px-4 py-3 text-xs font-mono">
        <span className="text-sky-300">누적 팝: {totalPopped.toLocaleString()}회</span>
        <span className="text-amber-300">황금 팝: {goldPopped.toLocaleString()}회</span>
        <span className="text-slate-300">
          남은 칸: {bubbles.filter((b) => !b.popped).length} / {GRID_SIZE}
        </span>
        <span
          aria-live="off"
          className={`ml-auto rounded-full bg-amber-400 px-3 py-0.5 font-bold text-slate-950 transition-opacity ${
            combo >= 2 ? 'opacity-100' : 'opacity-0'
          }`}
        >
          콤보 ×{combo + 1}
        </span>
      </div>

      <div
        data-nofx
        className="grid touch-none grid-cols-6 gap-2.5 rounded-2xl border-2 border-slate-700 bg-slate-950 p-4 select-none sm:grid-cols-8"
        onPointerDown={(e) => {
          draggingRef.current = true;
          const hit = indexAt(e.clientX, e.clientY);
          if (hit) pop(hit.index, e.timeStamp, hit.el);
        }}
        onPointerMove={(e) => {
          if (!draggingRef.current) return;
          const hit = indexAt(e.clientX, e.clientY);
          if (hit) pop(hit.index, e.timeStamp, hit.el);
        }}
        onPointerUp={() => {
          draggingRef.current = false;
        }}
        onPointerCancel={() => {
          draggingRef.current = false;
        }}
        onPointerLeave={() => {
          draggingRef.current = false;
        }}
      >
        {bubbles.map((bubble, index) => (
          <button
            key={bubble.id}
            type="button"
            data-bubble={index}
            aria-label={
              bubble.popped
                ? '터진 뽁뽁이'
                : bubble.isGold
                ? '황금 뽁뽁이 터뜨리기'
                : '뽁뽁이 터뜨리기'
            }
            // 마우스·터치는 위의 pointerdown이 처리하고, 키보드(Enter/Space)만 여기서 처리
            onClick={(e) => {
              if (e.detail === 0) pop(index, e.timeStamp, e.currentTarget);
            }}
            className={`aspect-square rounded-full ${
              bubble.popped
                ? 'animate-bubble-pop scale-90 border border-slate-800 bg-slate-900 shadow-inner'
                : bubble.isGold
                ? 'animate-pulse border-2 border-amber-200 bg-gradient-to-br from-amber-200 via-amber-400 to-amber-600 shadow-md shadow-amber-500/30'
                : 'border-2 border-sky-300/50 bg-gradient-to-br from-sky-200/90 via-sky-400/80 to-sky-600/90 shadow-md shadow-black/40'
            }`}
          />
        ))}
      </div>
    </section>
  );
}
