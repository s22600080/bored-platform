'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useUserProgress, localDateKey } from '@/hooks/useUserProgress';
import Mascot, { type MascotMood } from '@/components/Mascot';
import { CONTENTS, type ContentItem } from '@/data/contents';
import EscapeButton from '@/components/EscapeButton';
import { DailyCard } from '@/components/Daily';
import ContentCard from '@/components/ContentCard';

type HomeContentItem = ContentItem;

interface TimePreset {
  id: string;
  label: string;
  sublabel: string;
  durations: HomeContentItem['duration'][];
}

const TIME_PRESETS: TimePreset[] = [
  {
    id: 'quick',
    label: '그냥 잠깐 — 1~3분',
    sublabel: '즉석 반응·짧은 카드·반사신경',
    durations: ['1분 이하', '1~5분'],
  },
  {
    id: 'play',
    label: '재미있게 놀기 — 5~15분',
    sublabel: '탐험·휴식·몰입형 흐름',
    durations: ['5~15분', '1~5분'],
  },
  {
    id: 'make',
    label: '무언가 만들기 — 15~30분',
    sublabel: '창작·시뮬레이션 중심',
    durations: ['15~30분', '5~15분'],
  },
  {
    id: 'discover',
    label: '새로운 것 발견하기 — 시간 제한 없음',
    sublabel: '제한 없이 자유롭게 둘러보기',
    durations: ['1분 이하', '1~5분', '5~15분', '15~30분', '30분 이상'],
  },
];

/** 110개 앞에서 고르다 지치지 않게, 지금 기분에 맞는 세 개만 보여 준다 */
const MOODS: { label: string; slugs: string[] }[] = [
  { label: '30초만', slugs: ['reaction-test', 'whack-a-mole', 'bubble-wrap'] },
  { label: '머리 쓰기 싫어', slugs: ['zone-out', 'bubble-wrap', 'daily-fortune'] },
  { label: '이기고 싶어', slugs: ['omok', 'connect-four', 'othello'] },
  { label: '머리 쓰고 싶어', slugs: ['mini-sudoku', 'minesweeper-variant', 'infinite-scroll-quiz'] },
];

function PickThree() {
  const [mood, setMood] = useState(0);
  return (
    <section aria-label="지금 기분에 맞는 세 가지" className="space-y-3">
      <h2 className="text-xl font-bold text-white">지금 어떤 기분이에요?</h2>
      <div className="flex flex-wrap gap-2">
        {MOODS.map((m, i) => (
          <button
            key={m.label}
            type="button"
            aria-pressed={i === mood}
            onClick={() => setMood(i)}
            className={`min-h-11 rounded-full px-4 text-sm font-bold ${i === mood ? 'bg-amber-400 text-slate-950' : 'border-2 border-slate-700 bg-slate-900 text-slate-200'}`}
          >
            {m.label}
          </button>
        ))}
      </div>
      <p className="text-xs text-slate-300">옆에 적힌 것은 한 번 하는 데 걸리는 시간이에요. 기록은 이 기기에만 남아요.</p>
      <div className="grid gap-2 sm:grid-cols-3">
        {MOODS[mood].slugs.map((slug) => {
          const item = CONTENTS.find((c) => c.slug === slug);
          return item ? (
            <Link key={slug} href={`/play/${slug}`} className="flex min-h-16 items-center justify-between gap-3 rounded-2xl border-2 border-slate-700 bg-slate-900 px-4 py-3 hover:border-sky-400">
              <span className="font-bold text-white">{item.title}</span>
              <span className="shrink-0 text-xs text-slate-300">{item.duration}</span>
            </Link>
          ) : null;
        })}
      </div>
    </section>
  );
}

export default function HomePage() {
  const { hydrated, recentLogs, visitedCategories } = useUserProgress();

  // 심심함 지수: 오늘 해 본 활동이 많을수록 내려간다
  const todayKey = localDateKey();
  const todayCount = hydrated
    ? recentLogs.filter((log) => localDateKey(new Date(log.playedAt)) === todayKey).length
    : 0;
  const gauge = Math.max(5, 100 - todayCount * 20);
  const mood: MascotMood = gauge >= 80 ? 'bored' : gauge >= 40 ? 'ok' : 'happy';
  const moodText =
    mood === 'bored'
      ? '심각하게 심심함'
      : mood === 'ok'
      ? '슬슬 재밌어지는 중'
      : '심심함 거의 탈출!';

  const [selectedPresetId, setSelectedPresetId] = useState<string>('discover');

  const activePreset = useMemo(
    () =>
      TIME_PRESETS.find((preset) => preset.id === selectedPresetId) ??
      TIME_PRESETS[3],
    [selectedPresetId]
  );

  const availablePool = useMemo(() => {
    const readyFree = CONTENTS.filter(
      (item) => item.isReady && item.cost === '무료'
    );
    const byTime = readyFree.filter((item) =>
      activePreset.durations.includes(item.duration)
    );
    return byTime.length > 0 ? byTime : readyFree;
  }, [activePreset]);

  const recommendedList = useMemo(() => {
    const visitedSet = new Set(visitedCategories);
    const recentOrder = new Map(
      recentLogs.map((log, index) => [log.slug, index])
    );

    return [...availablePool]
      .sort((a, b) => {
        // 1순위: 아직 안 가본 카테고리 우선
        const aUnvisited = visitedSet.has(a.category) ? 1 : 0;
        const bUnvisited = visitedSet.has(b.category) ? 1 : 0;
        if (aUnvisited !== bUnvisited) return aUnvisited - bUnvisited;

        // 2순위: 최근 플레이 이력이 오래되었거나 없는 항목 우선
        const aRecentRank = recentOrder.has(a.slug)
          ? (recentOrder.get(a.slug) ?? 99)
          : -1;
        const bRecentRank = recentOrder.has(b.slug)
          ? (recentOrder.get(b.slug) ?? 99)
          : -1;
        return bRecentRank - aRecentRank;
      })
      .slice(0, 4);
  }, [availablePool, recentLogs, visitedCategories]);

  return (
    <main className="mx-auto max-w-5xl space-y-8 px-4 py-6 sm:py-10 text-slate-100">
      <PickThree />
      <DailyCard />

      {/* 히어로: 마스코트 + 심심함 지수 + 탈출 버튼 */}
      <section className="relative overflow-hidden rounded-3xl border-2 border-amber-400 bg-slate-900 p-6 shadow-[6px_6px_0_0_#ffd23f] sm:p-8">
        <div className="flex flex-col items-center gap-6 lg:flex-row lg:justify-between">
          <div className="max-w-xl space-y-4 text-center lg:text-left">
            <p className="text-xs font-bold tracking-widest text-amber-300 uppercase">
              BORED?
            </p>
            <h1 className="text-4xl leading-tight text-white sm:text-5xl">
              심심함을 재미로 바꾸는 공간
            </h1>
            <p className="text-sm leading-relaxed text-slate-300">
              못 고르겠으면 아래 단추를 누르세요. 하나를 골라 바로 열어 줘요.
            </p>

            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-3 text-xs">
                <span className="font-bold text-slate-100">지금 내 심심함 지수</span>
                <span className="font-mono font-bold text-amber-300">
                  {gauge}% · {moodText}
                </span>
              </div>
              <div
                role="progressbar"
                aria-label="심심함 지수"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={gauge}
                className="h-3.5 w-full overflow-hidden rounded-full border-2 border-slate-950 bg-slate-950"
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-400 to-amber-400 transition-[width] duration-500"
                  style={{ width: `${gauge}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-400">
                오늘 활동을 할수록 내려가요. 저를 콕 찔러 보세요.
              </p>
            </div>
          </div>

          <div className="flex w-full flex-col items-center gap-3 lg:w-auto">
            <Mascot mood={mood} />
            <EscapeButton pool={availablePool} />
          </div>
        </div>
      </section>

      {/* 고르다 지치지 않게 나머지는 접어 둔다 */}
      <details className="group space-y-8 rounded-3xl border-2 border-slate-700 p-4">
        <summary className="flex min-h-11 cursor-pointer items-center justify-between font-bold text-white">시간으로 고르기, 다른 추천 보기</summary>
      {/* 시간별 빠른 선택 */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">지금 어떤 걸 하고 싶나요?</h2>
          <Link
            href="/explore"
            className="text-xs font-semibold text-sky-400 hover:underline"
          >
            전체 필터 탐색 →
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {TIME_PRESETS.map((preset) => {
            const isSelected = preset.id === selectedPresetId;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => setSelectedPresetId(preset.id)}
                aria-pressed={isSelected}
                className={`rounded-2xl border-2 p-4 text-left transition ${
                  isSelected
                    ? 'border-sky-400 bg-slate-900 shadow-[4px_4px_0_0_#ff6b9d]'
                    : 'border-slate-800 bg-slate-900/40 hover:border-slate-700 hover:bg-slate-900/70'
                }`}
              >
                <div className="text-sm font-bold text-white">{preset.label}</div>
                <p className="mt-1 text-xs text-slate-400">{preset.sublabel}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* 오늘의 추천 */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-white">오늘의 추천</h2>
            <p className="text-xs text-slate-400">
              선택한 시간대({activePreset.label.split(' — ')[0]})와 방문 이력을 바탕으로 고른 활동입니다.
            </p>
          </div>
          <div className="flex gap-3 text-xs">
            <Link href="/history" className="text-slate-300 hover:text-white">
              나의 기록
            </Link>
            <Link href="/explore" className="text-slate-300 hover:text-white">
              전체 목록
            </Link>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {recommendedList.map((item) => {
            const isVisitedCat = visitedCategories.includes(item.category);
            const recentEntry = recentLogs.find((r) => r.slug === item.slug);

            return (
              <ContentCard
                key={item.slug}
                item={item}
                isNewCategory={hydrated && !isVisitedCat}
                playCount={hydrated ? (recentEntry?.count ?? 0) : 0}
              />
            );
          })}
        </div>
      </section>
      </details>
    </main>
  );
}
