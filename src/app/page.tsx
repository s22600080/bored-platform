'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useUserProgress, localDateKey } from '@/hooks/useUserProgress';
import Mascot, { type MascotMood } from '@/components/Mascot';
import { CATEGORIES, CONTENTS, type ContentItem } from '@/data/contents';
import EscapeButton from '@/components/EscapeButton';
import { DailyCard } from '@/components/Daily';
import ContentCard from '@/components/ContentCard';
import { CategoryIcon, shortCategory } from '@/components/CategoryIcon';
import { categoryColor } from '@/lib/categoryColor';

type HomeContentItem = ContentItem;

interface TimePreset {
  id: string;
  label: string;
  shortTime: string;
  sublabel: string;
  durations: HomeContentItem['duration'][];
}

const TIME_PRESETS: TimePreset[] = [
  {
    id: 'quick',
    label: '잠깐 숨 돌리기',
    shortTime: '1~3분',
    sublabel: '즉석 반응·짧은 카드·반사신경',
    durations: ['1분 이하', '1~5분'],
  },
  {
    id: 'play',
    label: '재미있게 놀기',
    shortTime: '5~15분',
    sublabel: '탐험·휴식·몰입형 흐름',
    durations: ['5~15분', '1~5분'],
  },
  {
    id: 'make',
    label: '무언가 만들기',
    shortTime: '15~30분',
    sublabel: '창작·시뮬레이션 중심',
    durations: ['15~30분', '5~15분'],
  },
  {
    id: 'discover',
    label: '제한 없이 발견',
    shortTime: '전체',
    sublabel: '안 가본 영역 우선 추천',
    durations: ['1분 이하', '1~5분', '5~15분', '15~30분', '30분 이상'],
  },
];

/** 120개 앞에서 고르다 지치지 않게, 지금 기분에 맞는 세 개만 바로 열어 준다 */
const MOODS: { label: string; tagline: string; slugs: string[] }[] = [
  {
    label: '30초만',
    tagline: '바로 손맛 보는 초고속 3종',
    slugs: ['reaction-test', 'whack-a-mole', 'bubble-wrap'],
  },
  {
    label: '머리 쓰기 싫어',
    tagline: '생각 비우고 톡톡 누르기',
    slugs: ['zone-out', 'bubble-wrap', 'daily-fortune'],
  },
  {
    label: '이기고 싶어',
    tagline: '봇과 한 판 승부',
    slugs: ['omok', 'connect-four', 'othello'],
  },
  {
    label: '머리 쓰고 싶어',
    tagline: '퍼즐과 추리로 두뇌 워밍업',
    slugs: ['mini-sudoku', 'minesweeper-variant', 'infinite-scroll-quiz'],
  },
];

function PickThree() {
  const [mood, setMood] = useState(0);
  const current = MOODS[mood];

  return (
    <section aria-label="지금 기분에 맞는 세 가지" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold tracking-wider text-amber-300 uppercase">
            QUICK PICK
          </p>
          <h2 className="mt-0.5 text-xl font-extrabold text-white sm:text-2xl">
            지금 어떤 기분이에요?
          </h2>
        </div>
        <p className="text-xs text-slate-400">
          {current.tagline} · 기록은 이 기기에만 저장돼요
        </p>
      </div>

      {/* 세그먼트 기분 선택기 */}
      <div className="flex flex-wrap gap-2">
        {MOODS.map((m, i) => {
          const active = i === mood;
          return (
            <button
              key={m.label}
              type="button"
              aria-pressed={active}
              onClick={() => setMood(i)}
              className={`min-h-10 rounded-xl px-4 py-2 text-xs font-bold transition-all sm:text-sm ${
                active
                  ? 'bg-amber-400 text-slate-950 shadow-[0_4px_16px_-4px_rgba(255,201,60,0.45)]'
                  : 'border border-white/[0.08] bg-slate-900/80 text-slate-300 hover:border-white/20 hover:text-white'
              }`}
            >
              {m.label}
            </button>
          );
        })}
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {current.slugs.map((slug) => {
          const item = CONTENTS.find((c) => c.slug === slug);
          if (!item) return null;
          return (
            <Link
              key={slug}
              href={`/play/${slug}`}
              data-cat={categoryColor(item.category)}
              className="pop pop-hover group flex flex-col justify-between gap-3 rounded-2xl p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="cat-pill inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-bold">
                  <CategoryIcon category={item.category} className="h-3 w-3" />
                  <span>{shortCategory(item.category)}</span>
                </span>
                <span className="font-mono text-[11px] text-slate-400">
                  {item.duration}
                </span>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-base font-bold text-white transition-colors group-hover:text-[var(--c)]">
                    {item.title}
                  </span>
                  <span
                    aria-hidden="true"
                    className="text-sm text-slate-500 transition-all group-hover:translate-x-0.5 group-hover:text-[var(--c)]"
                  >
                    →
                  </span>
                </div>
                <p className="line-clamp-1 text-xs text-slate-400">
                  {item.description}
                </p>
              </div>
            </Link>
          );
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

  const categoryCounts = useMemo(
    () =>
      CATEGORIES.map((cat) => ({
        name: cat,
        count: CONTENTS.filter((c) => c.category === cat).length,
        visited: hydrated && visitedCategories.includes(cat),
      })),
    [hydrated, visitedCategories]
  );

  return (
    <main className="mx-auto max-w-6xl space-y-10 px-4 py-6 text-slate-100 sm:py-10">
      {/* 1. 히어로 스테이지: 왼쪽 헤드라인 + 심심함 HUD + 탈출 버튼 / 오른쪽 마스코트 쇼케이스 */}
      <section className="surface relative overflow-hidden rounded-[2rem] p-6 sm:p-9 lg:p-10">
        {/* 앰비언트 배경 광원 */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-16 h-64 w-64 rounded-full bg-amber-400/12 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -bottom-24 h-64 w-64 rounded-full bg-sky-400/12 blur-3xl"
        />

        <div className="relative grid items-center gap-8 lg:grid-cols-[1.35fr_0.9fr]">
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-400/12 px-3 py-1 text-[11px] font-bold tracking-wider text-amber-300">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                {CONTENTS.length}종 무료 · 가입 없음
              </span>
              {hydrated && todayCount > 0 && (
                <span className="rounded-full border border-emerald-400/30 bg-emerald-400/12 px-3 py-1 font-mono text-[11px] font-bold text-emerald-300">
                  오늘 {todayCount}회 탈출 중
                </span>
              )}
            </div>

            <div className="space-y-3">
              <h1 className="font-display text-4xl leading-[1.15] text-white sm:text-5xl lg:text-[3.35rem]">
                심심함을 재미로
                <br />
                <span className="bg-gradient-to-r from-amber-300 via-amber-400 to-sky-300 bg-clip-text text-transparent">
                  바꾸는 공간
                </span>
              </h1>
              <p className="max-w-lg text-sm leading-relaxed text-slate-300 sm:text-base">
                1분짜리 엉뚱한 장난감부터 추리, 시뮬레이션, 봇 대결까지. 못 고르겠다면 아래 버튼만 눌러 바로 출발하세요.
              </p>
            </div>

            {/* 심심함 지수 HUD */}
            <div className="max-w-md space-y-2 rounded-2xl border border-white/[0.07] bg-slate-950/75 p-4">
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="font-bold text-slate-200">지금 내 심심함 지수</span>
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
                className="h-3 w-full overflow-hidden rounded-full border border-white/[0.07] bg-slate-900 p-0.5"
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-sky-400 to-amber-400 transition-[width] duration-500"
                  style={{ width: `${gauge}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-400">
                오늘 활동을 즐길수록 지수가 내려가고 물음표 씨 표정이 밝아져요.
              </p>
            </div>

            <div className="flex flex-wrap items-start gap-4 pt-1">
              <EscapeButton pool={availablePool} />
              <Link
                href="/explore"
                className="inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl border border-white/12 bg-white/[0.04] px-5 py-3 text-sm font-bold text-slate-200 transition hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
              >
                <span>전체 120종 둘러보기</span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>

          {/* 오른쪽 마스코트 쇼케이스 */}
          <div className="flex flex-col items-center justify-center rounded-3xl border border-white/[0.07] bg-slate-950/55 px-6 py-6 text-center">
            <Mascot mood={mood} />
            <p className="mt-2 text-xs font-semibold text-slate-300">
              물음표 씨를 콕 찔러 보세요
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              커서를 따라 눈이 움직여요
            </p>
          </div>
        </div>
      </section>

      {/* 2. 지금 기분에 맞는 세 가지 */}
      <PickThree />

      {/* 3. 벤토 2단: 오늘의 도전 + 7개 카테고리 지도 */}
      <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
        <DailyCard />

        <section
          aria-label="카테고리별 바로가기"
          className="surface flex flex-col justify-between gap-4 rounded-3xl p-5 sm:p-6"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                7 CATEGORIES
              </p>
              <h2 className="mt-0.5 text-lg font-extrabold text-white">
                카테고리별 놀이터
              </h2>
            </div>
            <Link
              href="/explore"
              className="text-xs font-semibold text-sky-400 hover:underline"
            >
              전체 탐색 →
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {categoryCounts.map((cat) => (
              <Link
                key={cat.name}
                href={`/explore?cat=${encodeURIComponent(cat.name)}`}
                data-cat={categoryColor(cat.name)}
                className="group flex items-center justify-between gap-2 rounded-xl border border-white/[0.07] bg-slate-950/70 px-3 py-2.5 transition hover:border-[var(--c-border)] hover:bg-slate-900"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--c-soft)] text-[var(--c)]">
                    <CategoryIcon category={cat.name} className="h-3.5 w-3.5" />
                  </span>
                  <span className="truncate text-xs font-semibold text-slate-200 group-hover:text-white">
                    {shortCategory(cat.name)}
                  </span>
                </span>
                <span className="shrink-0 font-mono text-[11px] text-slate-400">
                  {cat.count}
                </span>
              </Link>
            ))}
          </div>
        </section>
      </div>

      {/* 4. 시간대별 맞춤 추천 */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold tracking-wider text-sky-400 uppercase">
              TIME CURATION
            </p>
            <h2 className="mt-0.5 text-xl font-extrabold text-white sm:text-2xl">
              지금 여유 시간에 딱 맞는 추천
            </h2>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <Link href="/history" className="font-semibold text-slate-400 hover:text-white">
              나의 기록
            </Link>
            <Link href="/explore" className="font-semibold text-sky-400 hover:underline">
              전체 필터 탐색 →
            </Link>
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {TIME_PRESETS.map((preset) => {
            const isSelected = preset.id === selectedPresetId;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => setSelectedPresetId(preset.id)}
                aria-pressed={isSelected}
                className={`rounded-2xl border p-4 text-left transition-all ${
                  isSelected
                    ? 'border-sky-400/60 bg-sky-400/12 shadow-[0_0_0_1px_rgba(56,189,248,0.2)]'
                    : 'border-white/[0.07] bg-slate-900/60 hover:border-white/20 hover:bg-slate-900'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-white">{preset.label}</span>
                  <span
                    className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-bold ${
                      isSelected
                        ? 'bg-sky-400 text-slate-950'
                        : 'bg-slate-950 text-slate-400'
                    }`}
                  >
                    {preset.shortTime}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-slate-400">{preset.sublabel}</p>
              </button>
            );
          })}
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
    </main>
  );
}
