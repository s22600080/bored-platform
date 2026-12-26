'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useUserProgress } from '@/hooks/useUserProgress';
import { fx, vibrate } from '@/lib/feedback';

const REACTION_SLUG = 'reaction-test';

type GamePhase = 'idle' | 'waiting' | 'ready' | 'result' | 'too-early';

export default function ReactionGame() {
  const { recentLogs, recordScore } = useUserProgress();
  const [phase, setPhase] = useState<GamePhase>('idle');
  const [reactionMs, setReactionMs] = useState<number | null>(null);
  const [bestMs, setBestMs] = useState<number | null>(null);
  const [attempts, setAttempts] = useState<number[]>([]);

  const startTimeRef = useRef<number>(0);
  const timeoutRef = useRef<number | null>(null);

  const clearScheduled = () => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  };

  useEffect(() => {
    // 기다리는 사이에 다른 탭으로 가면 그 판은 없던 것으로 한다(12초 같은 엉뚱한 기록이 남지 않게)
    const away = () => {
      if (!document.hidden) return;
      clearScheduled();
      setPhase((p) => (p === 'waiting' || p === 'ready' ? 'idle' : p));
    };
    document.addEventListener('visibilitychange', away);
    return () => {
      document.removeEventListener('visibilitychange', away);
      clearScheduled();
    };
  }, []);

  const startRound = () => {
    clearScheduled();
    fx.flip();
    setPhase('waiting');
    const delayMs = 1400 + Math.floor(Math.random() * 2600);
    timeoutRef.current = window.setTimeout(() => {
      startTimeRef.current = performance.now();
      setPhase('ready');
      // 소리와 진동으로도 알려 준다: 화면을 안 봐도 반응할 수 있다
      fx.ready();
      vibrate(35);
    }, delayMs);
  };

  const handleBoardClick = () => {
    if (phase === 'idle' || phase === 'result' || phase === 'too-early') {
      startRound();
      return;
    }

    if (phase === 'waiting') {
      clearScheduled();
      setPhase('too-early');
      fx.fail();
      vibrate(120);
      return;
    }

    if (phase === 'ready') {
      const elapsed = Math.max(1, Math.round(performance.now() - startTimeRef.current));
      // 사람은 0.1초보다 빨리 반응할 수 없다. 찍어서 맞힌 것은 기록하지 않는다
      if (elapsed < 100) {
        setPhase('too-early');
        fx.fail();
        return;
      }
      setReactionMs(elapsed);
      setAttempts((prev) => [elapsed, ...prev].slice(0, 5));
      setBestMs((prev) => (prev === null ? elapsed : Math.min(prev, elapsed)));
      setPhase('result');
      recordScore(REACTION_SLUG, elapsed);
      fx.ding(elapsed);
      vibrate(15);
    }
  };

  const boardStyle =
    phase === 'ready'
      ? 'border-emerald-400 bg-emerald-500 text-slate-950'
      : phase === 'waiting'
      ? 'border-rose-500/70 bg-rose-950/70 text-rose-100'
      : phase === 'too-early'
      ? 'border-amber-400/70 bg-amber-950/60 text-amber-100'
      : 'border-slate-800 bg-slate-900/70 text-slate-100';

  // 저장된 최고 기록(이전 방문 포함)과 이번 방문 기록 중 더 좋은 값
  const storedBest = recentLogs.find((l) => l.slug === REACTION_SLUG)?.bestScore;
  const shownBest = storedBest ?? bestMs;

  const avgMs =
    attempts.length > 0
      ? Math.round(attempts.reduce((a, b) => a + b, 0) / attempts.length)
      : null;

  return (
    <section className="mx-auto max-w-2xl space-y-5 pop rounded-2xl bg-slate-900 p-6 text-slate-100">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold">반응속도 테스트</h2>
          <p className="text-xs text-slate-400">
            초록색 화면으로 바뀌는 순간 빠르게 클릭하세요.
          </p>
        </div>
        <div className="flex gap-2 font-mono text-xs">
          <span className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-emerald-300">
            최고: {shownBest != null ? `${shownBest} ms` : '-'}
          </span>
          <span className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-slate-300">
            평균: {avgMs !== null ? `${avgMs} ms` : '-'}
          </span>
        </div>
      </header>

      <button
        type="button"
        data-nofx
        // 손을 떼는 때가 아니라 닿는 순간을 잰다. 키보드로 누르면 click만 온다(detail 0).
        onPointerDown={(e) => { if (e.button === 0) handleBoardClick(); }}
        onClick={(e) => { if (e.detail === 0) handleBoardClick(); }}
        className={`flex min-h-[240px] w-full touch-manipulation flex-col items-center justify-center rounded-2xl border-2 p-6 text-center transition ${boardStyle}`}
      >
        {phase === 'idle' && (
          <>
            <span className="text-lg font-bold">클릭해서 테스트 시작</span>
            <span className="mt-2 text-xs text-slate-400">
              대기 중에는 누르지 말고 초록 신호를 기다리세요.
            </span>
          </>
        )}

        {phase === 'waiting' && (
          <>
            <span className="text-lg font-bold">초록색을 기다리세요...</span>
            <span className="mt-2 text-xs text-rose-200/80">
              아직 누르면 안 됩니다.
            </span>
          </>
        )}

        {phase === 'ready' && (
          <>
            <span className="text-2xl font-extrabold">지금 클릭!</span>
            <span className="mt-2 text-xs font-semibold text-slate-900">
              최대한 빨리 누르세요
            </span>
          </>
        )}

        {phase === 'too-early' && (
          <>
            <span className="text-lg font-bold">너무 일찍 눌렀어요!</span>
            <span className="mt-2 text-xs text-amber-200/90">
              이번 판은 기록하지 않아요. 클릭해서 다시 해 보세요.
            </span>
          </>
        )}

        {phase === 'result' && reactionMs !== null && (
          <>
            <span className="font-mono text-4xl font-extrabold">
              {reactionMs} ms
            </span>
            <span className="mt-2 text-xs text-slate-300">
              클릭해서 다음 판 도전하기
            </span>
          </>
        )}
      </button>

      {attempts.length > 0 && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 text-xs font-mono text-slate-300">
          최근 기록: {attempts.map((ms) => `${ms}ms`).join(' · ')}
        </div>
      )}
    </section>
  );
}
