'use client';

import React, { useEffect, useState } from 'react';
import { burstFrom, fx, vibrate } from '@/lib/feedback';
import { MYSTERY_CASES, MysteryCase } from '@/data/mysteryCases';

interface MysteryQuizProps {
  onComplete?: (payload: {
    caseId: string;
    isCorrect: boolean;
    remainingSec: number;
  }) => void;
}

export default function MysteryQuiz({ onComplete }: MysteryQuizProps) {
  const [caseIndex, setCaseIndex] = useState(0);
  const [attempt, setAttempt] = useState(0);
  // 단추는 맨 아래에 있으니, 새 사건은 처음부터 읽을 수 있게 올려 준다
  const top = () => window.scrollTo(0, 0);

  // key가 바뀌면 라운드 상태가 통째로 새로 시작된다 (효과로 상태를 되돌리지 않는다)
  return (
    <MysteryRound
      key={`${caseIndex}-${attempt}`}
      currentCase={MYSTERY_CASES[caseIndex]}
      caseIndex={caseIndex}
      onRetry={() => { setAttempt((a) => a + 1); top(); }}
      onNext={() => { setCaseIndex((prev) => (prev + 1) % MYSTERY_CASES.length); top(); }}
      onComplete={onComplete}
    />
  );
}

interface MysteryRoundProps {
  currentCase: MysteryCase;
  caseIndex: number;
  onRetry: () => void;
  onNext: () => void;
  onComplete?: MysteryQuizProps['onComplete'];
}

function MysteryRound({
  currentCase,
  caseIndex,
  onRetry,
  onNext,
  onComplete,
}: MysteryRoundProps) {
  const [secondsLeft, setSecondsLeft] = useState(currentCase.timeLimitSec);
  const [revealedClueIds, setRevealedClueIds] = useState<string[]>(() =>
    currentCase.clues.slice(0, 1).map((clue) => clue.id)
  );
  const [selectedSuspectId, setSelectedSuspectId] = useState<string | null>(null);
  const [showHintId, setShowHintId] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const isTimeOver = secondsLeft <= 0 && !submitted;
  const isFinished = submitted || isTimeOver;
  const isCorrect = selectedSuspectId === currentCase.culpritId;

  useEffect(() => {
    if (isFinished) return;

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isFinished]);

  // 마지막 10초는 초침 소리, 시간 초과는 실패음
  useEffect(() => {
    if (!isFinished && secondsLeft > 0 && secondsLeft <= 10) fx.tick(110 - secondsLeft * 9);
    if (isFinished && !submitted && secondsLeft === 0) {
      fx.fail();
      vibrate(140);
    }
  }, [secondsLeft, isFinished, submitted]);

  const toggleClue = (clueId: string) => {
    setRevealedClueIds((prev) =>
      prev.includes(clueId) ? prev : [...prev, clueId]
    );
  };

  const handleSubmit = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (!selectedSuspectId || isFinished) return;
    setSubmitted(true);
    if (selectedSuspectId === currentCase.culpritId) {
      fx.success();
      vibrate([20, 40, 20, 40, 60]);
      burstFrom(event.currentTarget, 30);
    } else {
      fx.fail();
      vibrate(140);
    }
    onComplete?.({
      caseId: currentCase.id,
      isCorrect: selectedSuspectId === currentCase.culpritId,
      remainingSec: secondsLeft,
    });
  };

  return (
    <section className="mx-auto max-w-3xl space-y-6 pop rounded-2xl bg-slate-900 p-6 text-slate-100">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <p className="text-xs font-medium tracking-wider text-amber-400 uppercase">
            사건 #{caseIndex + 1} / {MYSTERY_CASES.length}
          </p>
          <h2 className="mt-1 text-xl font-bold">{currentCase.title}</h2>
        </div>

        <div
          className={`rounded-xl px-4 py-2 text-right font-mono text-sm font-semibold ${
            secondsLeft <= 15 && !isFinished
              ? 'bg-rose-950 text-rose-300 border border-rose-700'
              : 'bg-slate-900 text-slate-200 border border-slate-700'
          }`}
        >
          <div>남은 시간</div>
          <div className="text-lg">{secondsLeft}초</div>
        </div>
      </header>

      <div className="rounded-xl bg-slate-900/80 p-4 text-sm leading-relaxed text-slate-200">
        {currentCase.summary}
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-300">
            현장 단서 ({revealedClueIds.length}/{currentCase.clues.length} 확인)
          </h3>
          <span className="text-xs text-slate-400">단서를 눌러 내용을 확인하세요</span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {currentCase.clues.map((clue) => {
            const isOpen = revealedClueIds.includes(clue.id);
            return (
              <button
                key={clue.id}
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggleClue(clue.id)}
                className={`rounded-xl border p-3.5 text-left transition ${
                  isOpen
                    ? 'border-sky-700/70 bg-slate-900 text-slate-100'
                    : 'border-slate-800 bg-slate-900/40 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                <div className="text-xs font-semibold text-sky-400">
                  {clue.label}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed">
                  {isOpen ? clue.detail : '눌러서 단서 보기'}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-300">용의자 알리바이</h3>
        <div className="space-y-2.5">
          {currentCase.suspects.map((suspect) => {
            const isSelected = selectedSuspectId === suspect.id;
            const isCulprit = suspect.id === currentCase.culpritId;

            return (
              <div
                key={suspect.id}
                className={`rounded-xl border p-4 transition ${
                  isFinished && isCulprit
                    ? 'border-emerald-500 bg-emerald-950/30'
                    : isSelected
                    ? 'border-amber-400 bg-slate-900'
                    : 'border-slate-800 bg-slate-900/50'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={isFinished}
                    aria-pressed={isSelected}
                    onClick={() => setSelectedSuspectId(suspect.id)}
                    className="flex items-center gap-2 text-left disabled:cursor-default"
                  >
                    <span
                      className={`h-4 w-4 rounded-full border ${
                        isSelected
                          ? 'border-amber-400 bg-amber-400'
                          : 'border-slate-500'
                      }`}
                    />
                    <span className="font-semibold text-slate-100">
                      {suspect.name}
                    </span>
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-xs text-slate-300">
                      {suspect.role}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setShowHintId((prev) =>
                        prev === suspect.id ? null : suspect.id
                      )
                    }
                    className="text-xs text-amber-300 underline underline-offset-4 hover:text-amber-200"
                  >
                    {showHintId === suspect.id ? '힌트 닫기' : '모순 힌트'}
                  </button>
                </div>

                <p className="mt-2 text-sm text-slate-300">“{suspect.alibi}”</p>

                {showHintId === suspect.id && (
                  <p className="mt-2 rounded-lg bg-amber-950/40 px-3 py-2 text-xs text-amber-200">
                    힌트: {suspect.contradictionHint}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {!isFinished ? (
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            disabled={!selectedSuspectId}
            onClick={handleSubmit}
            className="rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500"
          >
            범인 지목하기
          </button>
        </div>
      ) : (
        <div className="space-y-4 rounded-2xl border border-slate-700 bg-slate-900 p-5">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-base font-bold">
              {isTimeOver
                ? '시간 초과! 제한 시간 60초가 끝났습니다.'
                : isCorrect
                ? '정답입니다! 모순을 정확히 짚어냈습니다.'
                : '오답입니다. 단서와 진술의 시점을 다시 맞춰보세요.'}
            </h4>
            {submitted && (
              <span className="rounded-full bg-slate-800 px-3 py-1 text-xs font-mono text-slate-200">
                남은 시간 {secondsLeft}초
              </span>
            )}
          </div>

          <p className="text-sm leading-relaxed text-slate-300">
            {currentCase.explanation}
          </p>

          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={onRetry}
              className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800"
            >
              이 사건 다시 풀기
            </button>
            <button
              type="button"
              onClick={onNext}
              className="rounded-xl bg-sky-500 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-sky-400"
            >
              다음 사건으로 이동
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
