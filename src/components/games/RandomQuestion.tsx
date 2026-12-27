'use client';

import React, { useMemo, useState } from 'react';
import { fx, vibrate } from '@/lib/feedback';

interface QuestionItem {
  id: number;
  category: '가벼운 질문' | '생각거리' | '상상 질문';
  prompt: string;
  tip: string;
}

const QUESTIONS: QuestionItem[] = [
  {
    id: 1,
    category: '가벼운 질문',
    prompt: '오늘 하루 중 가장 먼저 떠오르는 장면은 무엇인가요?',
    tip: '거창한 사건보다 사소한 한 컷을 떠올려 보세요.',
  },
  {
    id: 2,
    category: '가벼운 질문',
    prompt: '지금 당장 30분만 자유 시간이 생긴다면 무엇을 하고 싶나요?',
    tip: '해야 할 일 말고 순수하게 하고 싶은 것 하나만 골라보세요.',
  },
  {
    id: 3,
    category: '생각거리',
    prompt: '요즘 내 시간을 가장 많이 잡아먹는 습관 하나는 무엇일까요?',
    tip: '좋고 나쁨을 떠나 패턴만 객관적으로 적어보세요.',
  },
  {
    id: 4,
    category: '생각거리',
    prompt: '최근에 "이건 꽤 잘 풀렸다"고 느꼈던 순간은 언제였나요?',
    tip: '작은 성취나 문제 해결 경험도 좋습니다.',
  },
  {
    id: 5,
    category: '상상 질문',
    prompt: '내일 하루 동안 말 대신 짧은 메모 쪽지로만 소통해야 한다면 어떨까요?',
    tip: '대화 방식이 바뀌면 어떤 말이 줄어들까요?',
  },
  {
    id: 6,
    category: '상상 질문',
    prompt: '나만의 작은 박물관을 만든다면 첫 번째 전시품으로 무엇을 둘까요?',
    tip: '물건일 수도 있고, 기억이나 규칙일 수도 있습니다.',
  },
  {
    id: 7,
    category: '생각거리',
    prompt: '요즘 가장 흥미가 생기는 주제는 무엇인가요?',
    tip: '왜 끌리는지 한 줄로 덧붙여 보세요.',
  },
  {
    id: 8,
    category: '가벼운 질문',
    prompt: '지금 주변에서 보이는 것 중 색깔이 가장 눈에 띄는 물건은 무엇인가요?',
    tip: '잠시 시선을 주변으로 돌려보세요.',
  },
  {
    id: 9,
    category: '가벼운 질문',
    prompt: '지금 가장 먹고 싶은 간식은 무엇인가요?',
    tip: '배고프지 않아도 괜찮아요. 떠오르는 첫 번째를 고르세요.',
  },
  {
    id: 10,
    category: '가벼운 질문',
    prompt: '요즘 자주 듣는 노래 한 곡을 꼽는다면요?',
    tip: '제목이 기억나지 않으면 분위기를 떠올려 보세요.',
  },
  {
    id: 11,
    category: '가벼운 질문',
    prompt: '오늘 가장 웃겼던 순간이 있나요?',
    tip: '아주 사소한 장면이어도 좋습니다.',
  },
  {
    id: 12,
    category: '가벼운 질문',
    prompt: '아침에 눈 뜨자마자 하는 첫 행동은 무엇인가요?',
    tip: '습관처럼 하는 행동일수록 재미있어요.',
  },
  {
    id: 13,
    category: '가벼운 질문',
    prompt: '지금 가장 가고 싶은 장소 한 곳은 어디인가요?',
    tip: '멀어도 되고 동네 골목이어도 됩니다.',
  },
  {
    id: 14,
    category: '가벼운 질문',
    prompt: '최근에 새로 알게 된 사소한 사실 하나는 무엇인가요?',
    tip: '쓸모없는 지식일수록 환영입니다.',
  },
  {
    id: 15,
    category: '가벼운 질문',
    prompt: '이번 주에 꼭 해 보고 싶은 작은 일 하나는요?',
    tip: '10분 안에 끝나는 일이면 충분해요.',
  },
  {
    id: 16,
    category: '가벼운 질문',
    prompt: '가장 좋아하는 계절과 그 이유는 무엇인가요?',
    tip: '냄새나 소리로 떠올려 보세요.',
  },
  {
    id: 17,
    category: '생각거리',
    prompt: '다시 배워 보고 싶은 것이 있다면 무엇인가요?',
    tip: '어릴 때 포기했던 것도 좋습니다.',
  },
  {
    id: 18,
    category: '생각거리',
    prompt: '나를 가장 편안하게 만드는 장소나 사람은 어디, 누구인가요?',
    tip: '왜 편안한지 한 줄만 덧붙여 보세요.',
  },
  {
    id: 19,
    category: '생각거리',
    prompt: '최근 일주일 중 가장 에너지를 얻은 순간은 언제였나요?',
    tip: '반대로 에너지를 잃은 순간과도 비교해 보세요.',
  },
  {
    id: 20,
    category: '생각거리',
    prompt: '미루고 있는 일 중 5분이면 시작할 수 있는 것은 무엇인가요?',
    tip: '시작만 하면 절반은 한 겁니다.',
  },
  {
    id: 21,
    category: '생각거리',
    prompt: '1년 전의 나에게 해 주고 싶은 말은 무엇인가요?',
    tip: '조언보다 격려가 어울릴 수도 있어요.',
  },
  {
    id: 22,
    category: '생각거리',
    prompt: '내가 가장 오래 지켜 온 습관은 무엇인가요?',
    tip: '작은 습관일수록 오래 갑니다.',
  },
  {
    id: 23,
    category: '생각거리',
    prompt: '돈이나 시간 걱정이 없다면 이번 달에 무엇을 하고 싶나요?',
    tip: '현실적인 제약은 잠시 내려놓으세요.',
  },
  {
    id: 24,
    category: '생각거리',
    prompt: '최근에 누군가에게 고마웠던 일은 무엇인가요?',
    tip: '전하지 못했다면 오늘 한 줄 보내 볼까요?',
  },
  {
    id: 25,
    category: '상상 질문',
    prompt: '하루 동안 동물이 될 수 있다면 어떤 동물이 되고 싶나요?',
    tip: '그 동물의 하루 일과를 상상해 보세요.',
  },
  {
    id: 26,
    category: '상상 질문',
    prompt: '내가 사는 동네가 갑자기 섬이 된다면 가장 먼저 무엇을 할까요?',
    tip: '생존 목록 세 가지를 꼽아 보세요.',
  },
  {
    id: 27,
    category: '상상 질문',
    prompt: '나만 쓸 수 있는 아주 쓸데없는 초능력을 하나 만든다면요?',
    tip: '쓸데없을수록 재미있습니다.',
  },
  {
    id: 28,
    category: '상상 질문',
    prompt: '10년 뒤 오늘의 나에게 편지가 온다면 첫 문장은 무엇일까요?',
    tip: '안부부터 물어볼까요, 자랑부터 할까요?',
  },
  {
    id: 29,
    category: '상상 질문',
    prompt: '세상의 모든 간판이 하루 동안 솔직해진다면 어떤 문구가 보일까요?',
    tip: '가장 웃긴 간판 하나를 떠올려 보세요.',
  },
  {
    id: 30,
    category: '상상 질문',
    prompt: '우주 정거장에서 한 달을 산다면 가장 그리울 것은 무엇일까요?',
    tip: '사소한 것이 의외로 큰 그리움이 됩니다.',
  },
  {
    id: 31,
    category: '상상 질문',
    prompt: '내 인생이 영화라면 지금은 몇 분쯤 지난 장면일까요?',
    tip: '지금 흐르는 배경음악도 상상해 보세요.',
  },
  {
    id: 32,
    category: '상상 질문',
    prompt: '하루 동안 모든 사람이 속마음을 말풍선으로 띄운다면 어떻게 될까요?',
    tip: '가장 곤란한 순간부터 떠올려 보세요.',
  },
];

type FilterCategory = '전체' | QuestionItem['category'];

export default function RandomQuestion() {
  const [filter, setFilter] = useState<FilterCategory>('전체');
  const [currentId, setCurrentId] = useState<number>(QUESTIONS[0].id);
  const [drawnCount, setDrawnCount] = useState(1);

  const pool = useMemo(() => {
    if (filter === '전체') return QUESTIONS;
    return QUESTIONS.filter((q) => q.category === filter);
  }, [filter]);

  const activeQuestion = useMemo(() => {
    return pool.find((q) => q.id === currentId) ?? pool[0] ?? QUESTIONS[0];
  }, [pool, currentId]);

  const handleNextQuestion = () => {
    if (pool.length === 0) return;
    fx.flip();
    vibrate(8);
    if (pool.length === 1) {
      setCurrentId(pool[0].id);
      setDrawnCount((c) => c + 1);
      return;
    }
    const candidates = pool.filter((q) => q.id !== activeQuestion.id);
    const picked = candidates[Math.floor(Math.random() * candidates.length)];
    setCurrentId(picked.id);
    setDrawnCount((c) => c + 1);
  };

  const handleFilterChange = (nextFilter: FilterCategory) => {
    setFilter(nextFilter);
    const nextPool =
      nextFilter === '전체'
        ? QUESTIONS
        : QUESTIONS.filter((q) => q.category === nextFilter);
    if (nextPool.length > 0) {
      setCurrentId(nextPool[0].id);
    }
  };

  return (
    <section className="mx-auto max-w-2xl space-y-5 pop rounded-3xl bg-slate-900 p-4 sm:p-6 text-slate-100">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">랜덤 질문 카드</h2>
          <p className="text-xs text-[#514759]">
            심심할 때 가볍게 꺼내 보는 질문 카드입니다.
          </p>
        </div>
        <span className="rounded-full border border-ink bg-[#ede8ff] px-3 py-1 font-mono text-xs text-[#514759]">
          뽑은 카드: {drawnCount}장
        </span>
      </header>

      <div className="flex flex-wrap gap-2">
        {(['전체', '가벼운 질문', '생각거리', '상상 질문'] as FilterCategory[]).map(
          (cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => handleFilterChange(cat)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                filter === cat
                  ? 'bg-teal-400 text-slate-950'
                  : 'border border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
              }`}
            >
              {cat}
            </button>
          )
        )}
      </div>

      <article
        key={activeQuestion.id}
        className="animate-card-in flex min-h-[200px] flex-col justify-between rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 to-slate-900/50 p-6"
      >
        <span className="inline-block w-fit rounded-md bg-teal-950 px-2.5 py-1 text-xs font-semibold text-teal-300">
          {activeQuestion.category}
        </span>

        <p className="my-5 text-lg font-bold leading-snug text-slate-100 sm:text-xl">
          “{activeQuestion.prompt}”
        </p>

        <p className="text-xs text-slate-400">힌트: {activeQuestion.tip}</p>
      </article>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleNextQuestion}
          className="rounded-xl bg-teal-400 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-teal-300"
        >
          다른 질문 뽑기
        </button>
      </div>
    </section>
  );
}
