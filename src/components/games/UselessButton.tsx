'use client';

import React, { useMemo, useState } from 'react';
import { burstFrom, fx, vibrate } from '@/lib/feedback';

const MAX_STEP = 100;

const STAGE_MESSAGES: { min: number; label: string; buttonText: string }[] = [
  { min: 1, label: '정말 아무 의미가 없는 버튼입니다.', buttonText: '눌러보기' },
  { min: 11, label: '아직도 아무 일도 일어나지 않았습니다.', buttonText: '계속 누르기' },
  { min: 26, label: '버튼이 슬슬 자리를 피하기 시작했습니다.', buttonText: '여기도 의미 없음' },
  { min: 50, label: '절반(50단계) 도달! 특별 보상은 없습니다.', buttonText: '왜 계속 누르세요?' },
  { min: 76, label: '거의 다 왔지만 여전히 결과물은 0입니다.', buttonText: '거의 다 옴(아마도)' },
  { min: 100, label: '100단계 완주! 축하합니다. 진짜 아무것도 없습니다.', buttonText: '100단계 달성 (처음부터)' },
];

export default function UselessButton() {
  const [step, setStep] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [logs, setLogs] = useState<string[]>([
    '1단계 진입: 버튼이 조용히 대기 중입니다.',
  ]);

  const currentStage = useMemo(() => {
    let matched = STAGE_MESSAGES[0];
    for (const item of STAGE_MESSAGES) {
      if (step >= item.min) matched = item;
    }
    return matched;
  }, [step]);

  const handlePress = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (step >= MAX_STEP) {
      fx.whoosh();
      vibrate(20);
      setStep(1);
      setOffset({ x: 0, y: 0 });
      setLogs(['1단계로 초기화되었습니다. 다시 의미 없는 여정을 시작합니다.']);
      return;
    }

    const nextStep = step + 1;
    setStep(nextStep);

    // 단계가 오를수록 높은 소리, 10단계마다 진동, 10·50·100단계는 폭죽
    fx.tick(nextStep);
    vibrate(nextStep % 10 === 0 ? [20, 40, 20] : 6);
    if (nextStep === 10 || nextStep === 50 || nextStep === 100) {
      fx.success();
      burstFrom(event.currentTarget, nextStep === 100 ? 40 : 22);
    }

    if (nextStep >= 25 && nextStep < 95 && nextStep % 2 === 0) {
      const dx = Math.round((Math.random() - 0.5) * 140);
      const dy = Math.round((Math.random() - 0.5) * 64);
      setOffset({ x: dx, y: dy });
    } else {
      setOffset({ x: 0, y: 0 });
    }

    const note =
      nextStep === 10
        ? '10단계: 손가락 운동 완료.'
        : nextStep === 50
        ? '50단계 체크포인트: 절반 통과, 보상은 공허함.'
        : nextStep === 100
        ? '100단계 도달: 완전한 무의미 성취!'
        : `${nextStep}단계: 카운터만 1 올랐습니다.`;

    setLogs((prev) => [note, ...prev].slice(0, 6));
  };

  const progressPct = Math.round((step / MAX_STEP) * 100);

  return (
    <section className="mx-auto max-w-2xl space-y-6 pop rounded-3xl bg-slate-900 p-4 sm:p-6 text-slate-100">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs font-mono text-[#5935ad]">
            STEP {step} / {MAX_STEP}
          </span>
          <h2 className="mt-0.5 text-xl font-bold">의미 없는 버튼 100단계</h2>
        </div>
        <span className="rounded-full bg-[#ede8ff] px-3 py-1 font-mono text-xs text-[#514759] border border-ink">
          진행률 {progressPct}%
        </span>
      </header>

      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-900">
        <div
          className="h-full bg-fuchsia-400 transition-all duration-200"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="flex min-h-[210px] flex-col items-center justify-center gap-5 rounded-2xl border border-slate-800 bg-slate-900/50 p-6 text-center">
        <p className="text-sm font-medium text-slate-200">
          {currentStage.label}
        </p>

        <button
          type="button"
          data-nofx
          onClick={handlePress}
          style={{
            transform: `translate(${offset.x}px, ${offset.y}px) scale(${
              step === 50 ? 1.12 : step > 85 ? 0.92 : 1
            })`,
          }}
          className={`rounded-2xl px-7 py-4 text-base font-bold transition duration-150 ${
            step === MAX_STEP
              ? 'bg-emerald-400 text-slate-950 hover:bg-emerald-300'
              : step >= 50
              ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
              : 'bg-fuchsia-700 text-white hover:bg-fuchsia-600'
          }`}
        >
          {currentStage.buttonText}
        </button>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
        <h3 className="text-xs font-semibold text-slate-400">상태 로그</h3>
        <ul className="mt-2 space-y-1 text-xs font-mono text-slate-300">
          {logs.map((entry, idx) => (
            <li key={`${entry}-${idx}`}>{entry}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
