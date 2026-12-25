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
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 text-slate-100">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <p className="text-xs font-bold tracking-wider text-emerald-400 uppercase">
            DAILY MISSIONS · {todayKey}
          </p>
          <h1 className="mt-1 text-2xl font-bold text-white">오늘의 미션</h1>
          <p className="mt-1 text-xs text-slate-400">
            활동을 실행하면 나의 기록과 연동되어 미션 달성 여부가 자동으로 체크됩니다.
          </p>
        </div>

        <div className="flex items-center gap-3 font-mono text-xs">
          <span className="rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2 text-slate-200">
            오늘 달성: {completedCount} / {DAILY_MISSIONS.length}
          </span>
          <span className="rounded-xl border border-emerald-800/60 bg-emerald-950/40 px-3.5 py-2 text-emerald-300">
            올클리어 일수: {completedDatesCount}일
          </span>
        </div>
      </header>

      <DailyCard />

      {/* 진행률 바 */}
      <section className="space-y-2.5 rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-200">
            {allCleared
              ? '오늘의 모든 미션을 완료했습니다!'
              : '미션 달성 진행률'}
          </span>
          <span className="font-mono font-bold text-emerald-300">
            {progressPct}%
          </span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-950">
          <div
            className="h-full bg-emerald-400 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </section>

      {/* 미션 목록 */}
      <section className="grid gap-4 sm:grid-cols-2">
        {missionResults.map((mission, idx) => (
          <article
            key={mission.id}
            className={`flex flex-col justify-between rounded-2xl border p-5 transition ${
              mission.completed
                ? 'border-emerald-500/60 bg-emerald-950/20'
                : 'border-slate-800 bg-slate-900/60'
            }`}
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs text-slate-400">
                  MISSION 0{idx + 1}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    mission.completed
                      ? 'bg-emerald-400 text-slate-950'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {mission.completed ? '완료됨' : `뱃지 · ${mission.rewardBadge}`}
                </span>
              </div>

              <h2 className="text-base font-bold text-white">{mission.title}</h2>
              <p className="text-xs leading-relaxed text-slate-300">
                {mission.description}
              </p>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-slate-800/80 pt-3">
              <span className="text-[11px] text-slate-400">
                {mission.completed
                  ? `획득 뱃지: ${mission.rewardBadge}`
                  : '진행 대기 중'}
              </span>

              <Link
                href={mission.targetHref}
                className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  mission.completed
                    ? 'border border-emerald-500/40 bg-emerald-950/50 text-emerald-200 hover:bg-emerald-900/50'
                    : 'bg-sky-400 text-slate-950 hover:bg-sky-300'
                }`}
              >
                {mission.completed ? '다시 하기' : mission.targetLabel}
              </Link>
            </div>
          </article>
        ))}
      </section>

      <AppPanel />
    </main>
  );
}
