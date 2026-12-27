'use client';

import React, { useEffect, useMemo } from 'react';
import Link from 'next/link';
import { AppPanel, DailyCard } from '@/components/Daily';
import { useUserProgress, localDateKey } from '@/hooks/useUserProgress';

interface DailyMission {
  id: string;
  title: string;
  description: string;
  targetHref: string;
  targetLabel: string;
  rewardBadge: string;
  checkCompleted: (params: {
    todayLogs: { slug: string; category: string; count: number; bestScore?: number }[];
    visitedCategories: string[];
  }) => boolean;
}

const DAILY_MISSIONS: DailyMission[] = [
  {
    id: 'mission-first-play',
    title: '심심함 시동 걸기',
    description: '오늘 아무 콘텐츠나 1개 이상 실행해 보세요.',
    targetHref: '/',
    targetLabel: '홈에서 바로 시작',
    rewardBadge: '첫 발자국',
    checkCompleted: ({ todayLogs }) => todayLogs.length >= 1,
  },
  {
    id: 'mission-mystery-solve',
    title: '1분 안에 단서 조합하기',
    description: '1분 밀실·알리바이 추리에 도전해 사건을 해결해 보세요.',
    targetHref: '/play/one-minute-mystery',
    targetLabel: '추리 퀴즈 열기',
    rewardBadge: '명탐정 후보',
    checkCompleted: ({ todayLogs }) =>
      todayLogs.some((log) => log.slug === 'one-minute-mystery'),
  },
  {
    id: 'mission-two-categories',
    title: '서로 다른 2개 카테고리 탐험',
    description: '오늘 서로 다른 2개 이상의 카테고리 활동을 경험해 보세요.',
    targetHref: '/explore',
    targetLabel: '카테고리 둘러보기',
    rewardBadge: '다채로운 취향',
    checkCompleted: ({ todayLogs }) => {
      const uniqueCats = new Set(todayLogs.map((log) => log.category));
      return uniqueCats.size >= 2;
    },
  },
  {
    id: 'mission-zoneout-or-bubble',
    title: '잠깐 머리 식히기',
    description: '뽁뽁이 무한 터뜨리기 또는 멍 때리기 화면으로 1분 휴식하기.',
    targetHref: '/play/zone-out',
    targetLabel: '멍 때리기 이동',
    rewardBadge: '여유 한 조각',
    checkCompleted: ({ todayLogs }) =>
      todayLogs.some(
        (log) => log.slug === 'zone-out' || log.slug === 'bubble-wrap'
      ),
  },
];

export default function MissionPage() {
  const { hydrated, recentLogs, visitedCategories, missionDays, saveMissionDay } =
    useUserProgress();

  const todayKey = useMemo(() => localDateKey(), []);

  // 기록은 UTC 시각(ISO)으로 저장되므로, 사용자의 로컬 날짜로 바꿔서 '오늘'을 판단한다
  const todayLogs = useMemo(() => {
    return recentLogs.filter((log) => localDateKey(new Date(log.playedAt)) === todayKey);
  }, [recentLogs, todayKey]);

  const missionResults = useMemo(() => {
    return DAILY_MISSIONS.map((mission) => ({
      ...mission,
      completed: mission.checkCompleted({ todayLogs, visitedCategories }),
    }));
  }, [todayLogs, visitedCategories]);

  const completedCount = missionResults.filter((m) => m.completed).length;
  const allCleared = completedCount === DAILY_MISSIONS.length;

  useEffect(() => {
    if (!hydrated) return;
    const clearedIds = missionResults.filter((m) => m.completed).map((m) => m.id);
    if (clearedIds.length > 0) saveMissionDay(todayKey, clearedIds);
  }, [hydrated, missionResults, todayKey, saveMissionDay]);

  const completedDatesCount = Object.values(missionDays).filter(
    (ids) => ids.length >= DAILY_MISSIONS.length
  ).length;

  const progressPct = Math.round((completedCount / DAILY_MISSIONS.length) * 100);

  return (
    <main className="app-page mx-auto max-w-4xl space-y-6 px-4 py-6 text-ink sm:py-8">
      {/* 퀘스트 보드 헤더 */}
      <header className="surface relative overflow-hidden rounded-3xl p-6 sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-12 h-48 w-48 rounded-full bg-emerald-400/12 blur-3xl"
        />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="font-mono text-xs font-bold tracking-wider text-emerald-400 uppercase">
              DAILY QUESTS · {todayKey}
            </p>
            <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
              오늘의 미션
            </h1>
            <p className="text-xs text-slate-400 sm:text-sm">
              활동을 실행하면 나의 기록과 연동되어 미션 달성 여부가 자동으로 체크돼요.
            </p>
          </div>

          <div className="flex items-center gap-2.5 font-mono text-xs">
            <div className="rounded-2xl border border-white/[0.08] bg-slate-950/80 px-4 py-2.5 text-center">
              <div className="text-[10px] text-slate-400">오늘 달성</div>
              <div className="mt-0.5 text-base font-bold text-white">
                {completedCount} / {DAILY_MISSIONS.length}
              </div>
            </div>
            <div className="rounded-2xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-2.5 text-center">
              <div className="text-[10px] text-emerald-300/80">올클리어</div>
              <div className="mt-0.5 text-base font-bold text-emerald-300">
                {completedDatesCount}일
              </div>
            </div>
          </div>
        </div>

        {/* 세그먼트 진행률 바 */}
        <div className="relative mt-6 space-y-2 rounded-2xl border border-white/[0.07] bg-slate-950/70 p-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-200">
              {allCleared
                ? '오늘의 모든 미션을 완료했어요!'
                : '오늘 미션 진행률'}
            </span>
            <span className="font-mono font-bold text-emerald-300">
              {progressPct}%
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {missionResults.map((m) => (
              <div
                key={m.id}
                className={`h-2.5 rounded-full transition-all duration-300 ${
                  m.completed
                    ? 'bg-gradient-to-r from-emerald-400 to-sky-400 shadow-[0_0_12px_rgba(52,211,153,0.45)]'
                    : 'bg-slate-800'
                }`}
              />
            ))}
          </div>
        </div>
      </header>

      <DailyCard />

      {/* 미션 카드 그리드 */}
      <section className="grid gap-4 sm:grid-cols-2">
        {missionResults.map((mission, idx) => (
          <article
            key={mission.id}
            className={`flex flex-col justify-between rounded-2xl p-5 transition-all ${
              mission.completed
                ? 'border border-emerald-400/40 bg-emerald-400/[0.07] shadow-[inset_0_1px_0_rgba(110,231,183,0.18)]'
                : 'surface'
            }`}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-lg font-mono text-xs font-bold ${
                      mission.completed
                        ? 'bg-emerald-400 text-slate-950'
                        : 'border border-white/10 bg-slate-950 text-slate-400'
                    }`}
                  >
                    {mission.completed ? '✓' : `0${idx + 1}`}
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">
                    MISSION 0{idx + 1}
                  </span>
                </div>

                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    mission.completed
                      ? 'border border-emerald-400/35 bg-emerald-400/15 text-emerald-300'
                      : 'border border-white/[0.08] bg-slate-950/80 text-slate-300'
                  }`}
                >
                  {mission.completed ? `획득 · ${mission.rewardBadge}` : `보상 · ${mission.rewardBadge}`}
                </span>
              </div>

              <div className="space-y-1">
                <h2 className="text-base font-bold text-white">{mission.title}</h2>
                <p className="text-xs leading-relaxed text-slate-300">
                  {mission.description}
                </p>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-white/[0.06] pt-3.5">
              <span className="text-[11px] font-medium text-slate-400">
                {mission.completed ? '완료됨' : '진행 대기 중'}
              </span>

              <Link
                href={mission.targetHref}
                className={`inline-flex min-h-9 items-center gap-1 rounded-xl px-4 py-1.5 text-xs font-bold transition ${
                  mission.completed
                    ? 'border border-emerald-400/35 bg-emerald-400/12 text-emerald-200 hover:bg-emerald-400/20'
                    : 'pop-btn bg-sky-400 text-slate-950 [--sh:#0284c7]'
                }`}
              >
                <span>{mission.completed ? '다시 하기' : mission.targetLabel}</span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </article>
        ))}
      </section>

      <AppPanel />
    </main>
  );
}
