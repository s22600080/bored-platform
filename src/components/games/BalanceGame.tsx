'use client';

import React, { useState } from 'react';
import { fx, vibrate } from '@/lib/feedback';
import { readGame, writeGame } from '@/lib/gameStore';

interface BalanceQuestion {
  id: number;
  tag: string;
  optionA: string;
  optionB: string;
}

const BALANCE_QUESTIONS: BalanceQuestion[] = [
  {
    id: 1,
    tag: '일상·식습관',
    optionA: '평생 모든 음식에서 탄산맛만 나기',
    optionB: '평생 모든 음료가 미지근한 물로 나오기',
  },
  {
    id: 2,
    tag: '디지털·생활',
    optionA: '스마트폰 배터리가 항상 17%에서 멈춤',
    optionB: '와이파이 속도가 10분마다 3초씩 끊김',
  },
  {
    id: 3,
    tag: '시간·기억',
    optionA: '어제 먹은 메뉴를 매일 아침 잊어버림',
    optionB: '오늘 들은 노래 한 소절이 하루 종일 재생됨',
  },
  {
    id: 4,
    tag: '초능력·제약',
    optionA: '투명인간이 되지만 신발과 옷은 안 보임',
    optionB: '순간이동이 되지만 도착지가 매번 5m 어긋남',
  },
  {
    id: 5,
    tag: '계절·환경',
    optionA: '1년 내내 한여름 장마 습도 유지',
    optionB: '1년 내내 칼바람 부는 한겨울 유지',
  },
  {
    id: 6,
    tag: '소통·언어',
    optionA: '말할 때마다 끝에 자동으로 "라고 말했지" 붙음',
    optionB: '한 달 동안 질문으로만 대화해야 함',
  },
  {
    id: 7,
    tag: '취미·공간',
    optionA: '집 안 모든 의자가 흔들의자임',
    optionB: '집 안 모든 조명이 보라색 네온등임',
  },
  {
    id: 8,
    tag: '운명·확률',
    optionA: '동전 던지기 앞면 확률 99%, 뒷면 1%',
    optionB: '가위바위보에서 절대 안 지지만 절대 못 이김(무승부만)',
  },
  {
    id: 9,
    tag: '이동·교통',
    optionA: '걸을 때마다 발소리 대신 삑삑이 소리 남',
    optionB: '엘리베이터를 타면 항상 한 층씩 섰다가 감',
  },
  {
    id: 10,
    tag: '최종 선택',
    optionA: '인터넷이 끊긴 쾌적한 오두막에서 1주일 살기',
    optionB: '초고속 인터넷이 되지만 1시간마다 알람 울리는 방에서 1주일 살기',
  },
];

interface PickRecord {
  questionId: number;
  tag: string;
  choice: 'A' | 'B';
  text: string;
}

export default function BalanceGame() {
  // 고른 것을 적어 두어, 나갔다 와도 하던 문제부터 이어진다
  const [chosen, setChosen] = useState(() => readGame<('A' | 'B')[]>('balance-now', []).slice(0, BALANCE_QUESTIONS.length));
  const save = (next: ('A' | 'B')[]) => {
    setChosen(next);
    writeGame('balance-now', next);
  };
  const index = chosen.length;
  const picks: PickRecord[] = chosen.map((choice, i) => {
    const q = BALANCE_QUESTIONS[i];
    return { questionId: q.id, tag: q.tag, choice, text: choice === 'A' ? q.optionA : q.optionB };
  });

  const isFinished = index >= BALANCE_QUESTIONS.length;
  const current = BALANCE_QUESTIONS[index];

  const handlePick = (choice: 'A' | 'B') => {
    if (!current) return;
    save([...chosen, choice]);
    // '나의 선택 패턴'에서 쓴다
    writeGame('balance-picks', [...readGame<string[]>('balance-picks', []), choice].slice(-300));

    fx.flip();
    if (index + 1 >= BALANCE_QUESTIONS.length) {
      fx.success();
      vibrate([15, 40, 15]);
    }
  };

  const handleRestart = () => {
    save([]);
  };

  const countA = picks.filter((p) => p.choice === 'A').length;

  return (
    <section className="mx-auto max-w-2xl space-y-6 pop rounded-3xl bg-slate-900 p-4 sm:p-6 text-slate-100">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">극단 밸런스 게임</h2>
          <p className="text-xs text-[#514759]">
            둘 중 덜 최악이거나 더 끌리는 쪽을 고르세요.
          </p>
        </div>
        <span className="rounded-full bg-[#ede8ff] px-3 py-1 font-mono text-xs text-[#514759] border border-ink">
          {Math.min(index + 1, BALANCE_QUESTIONS.length)} /{' '}
          {BALANCE_QUESTIONS.length}
        </span>
      </header>

      {!isFinished && current ? (
        <div className="space-y-4">
          <span className="inline-block rounded-md bg-indigo-950 px-2.5 py-1 text-xs font-semibold text-indigo-300">
            #{current.id} · {current.tag}
          </span>

          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => handlePick('A')}
              className="flex min-h-[140px] flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/70 p-5 text-left transition hover:border-sky-400 hover:bg-slate-900"
            >
              <span className="text-xs font-bold text-sky-400">선택 A</span>
              <p className="mt-2 text-sm font-semibold leading-relaxed text-slate-100">
                {current.optionA}
              </p>
              <span className="mt-4 text-[11px] text-slate-400">눌러서 고르기</span>
            </button>

            <button
              type="button"
              onClick={() => handlePick('B')}
              className="flex min-h-[140px] flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/70 p-5 text-left transition hover:border-rose-400 hover:bg-slate-900"
            >
              <span className="text-xs font-bold text-rose-400">선택 B</span>
              <p className="mt-2 text-sm font-semibold leading-relaxed text-slate-100">
                {current.optionB}
              </p>
              <span className="mt-4 text-[11px] text-slate-400">눌러서 고르기</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <p className="text-xs font-semibold text-amber-400">선택 요약</p>
            <h3 className="mt-1 text-lg font-bold">
              A 선택 {countA}개 · B 선택 {picks.length - countA}개
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              {countA > picks.length / 2
                ? 'A 쪽이 조금 더 견딜 만했나 봐요.'
                : countA < picks.length / 2
                ? 'B 쪽이 조금 더 견딜 만했나 봐요.'
                : 'A와 B를 딱 반반씩 골랐어요.'}
            </p>
          </div>

          <ul className="space-y-2 rounded-2xl border border-slate-800 bg-slate-900/40 p-4 text-xs">
            {picks.map((item) => (
              <li
                key={item.questionId}
                className="flex items-start justify-between gap-3 border-b border-slate-800/70 pb-2 last:border-b-0 last:pb-0"
              >
                <span className="text-slate-200">
                  <strong className="mr-1.5 text-slate-400">
                    Q{item.questionId}.
                  </strong>
                  {item.text}
                </span>
                <span
                  className={`shrink-0 rounded px-2 py-0.5 font-mono font-bold ${
                    item.choice === 'A'
                      ? 'bg-sky-950 text-sky-300'
                      : 'bg-rose-950 text-rose-300'
                  }`}
                >
                  {item.choice}
                </span>
              </li>
            ))}
          </ul>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleRestart}
              className="rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300"
            >
              처음부터 다시 하기
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
