'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { useUserProgress } from '@/hooks/useUserProgress';

type RoomThemeId = 'deep-sea' | 'midnight-study' | 'orbital-station';

interface RoomTheme {
  id: RoomThemeId;
  name: string;
  tagline: string;
  gradientClass: string;
  accentTextClass: string;
  badgeBgClass: string;
}

const ROOM_THEMES: RoomTheme[] = [
  {
    id: 'deep-sea',
    name: '심해 정원',
    tagline: '고요한 수심 아래 나만의 기록과 수집품을 가라앉혀 보관하는 공간',
    gradientClass: 'from-cyan-950/70 via-slate-950 to-blue-950/60',
    accentTextClass: 'text-cyan-300',
    badgeBgClass: 'border-cyan-500/50 bg-cyan-950/40 text-cyan-200',
  },
  {
    id: 'midnight-study',
    name: '심야 서재',
    tagline: '추리 노트와 질문 카드, 짧은 실험 기록이 정리된 서재형 아카이브',
    gradientClass: 'from-amber-950/50 via-slate-950 to-stone-900/70',
    accentTextClass: 'text-amber-300',
    badgeBgClass: 'border-amber-500/50 bg-amber-950/40 text-amber-200',
  },
  {
    id: 'orbital-station',
    name: '우주 관측소',
    tagline: '탐험 로그와 반사신경 측정 기록을 띄워 두는 궤도 전시실',
    gradientClass: 'from-indigo-950/70 via-slate-950 to-purple-950/50',
    accentTextClass: 'text-indigo-300',
    badgeBgClass: 'border-indigo-500/50 bg-indigo-950/40 text-indigo-200',
  },
];

interface TrophyBadge {
  id: string;
  title: string;
  source: string;
  conditionText: string;
  unlocked: boolean;
}

export default function SpacePage() {
  const {
    hydrated,
    recentLogs,
    favorites,
    visitedCategories,
    missionDays,
    roomTheme,
    setRoomTheme,
  } = useUserProgress();

  const themeId: RoomThemeId = ROOM_THEMES.some((t) => t.id === roomTheme)
    ? (roomTheme as RoomThemeId)
    : 'deep-sea';

  const earnedMissionIds = useMemo(
    () => Array.from(new Set(Object.values(missionDays).flat())),
    [missionDays]
  );
  const clearedDaysCount = Object.values(missionDays).filter((ids) => ids.length >= 4).length;

  const handleSelectTheme = (nextId: RoomThemeId) => setRoomTheme(nextId);

  const activeTheme = useMemo(
    () => ROOM_THEMES.find((t) => t.id === themeId) ?? ROOM_THEMES[0],
    [themeId]
  );

  const totalPlays = useMemo(
    () => recentLogs.reduce((acc, log) => acc + log.count, 0),
    [recentLogs]
  );

  const trophies: TrophyBadge[] = useMemo(() => {
    return [
      {
        id: 'mission-first-play',
        title: '첫 발자국',
        source: '오늘의 미션',
        conditionText: '첫 번째 활동 실행하기',
        unlocked:
          earnedMissionIds.includes('mission-first-play') || recentLogs.length >= 1,
      },
      {
        id: 'mission-mystery-solve',
        title: '명탐정 후보',
        source: '오늘의 미션',
        conditionText: '1분 밀실·알리바이 추리 참여',
        unlocked:
          earnedMissionIds.includes('mission-mystery-solve') ||
          recentLogs.some((l) => l.slug === 'one-minute-mystery'),
      },
      {
        id: 'mission-two-categories',
        title: '다채로운 취향',
        source: '오늘의 미션',
        conditionText: '서로 다른 2개 이상 카테고리 탐험',
        unlocked:
          earnedMissionIds.includes('mission-two-categories') ||
          visitedCategories.length >= 2,
      },
      {
        id: 'mission-zoneout-or-bubble',
        title: '여유 한 조각',
        source: '오늘의 미션',
        conditionText: '뽁뽁이 또는 멍 때리기 휴식',
        unlocked:
          earnedMissionIds.includes('mission-zoneout-or-bubble') ||
          recentLogs.some(
            (l) => l.slug === 'zone-out' || l.slug === 'bubble-wrap'
          ),
      },
      {
        id: 'explorer-all-5',
        title: '5대 영역 개척자',
        source: '활동 업적',
        conditionText: '5개 카테고리 모두 방문하기',
        unlocked: visitedCategories.length >= 5,
      },
      {
        id: 'collector-10-plays',
        title: '심심함 탈출 전문가',
        source: '활동 업적',
        conditionText: '누적 10회 이상 활동 실행',
        unlocked: totalPlays >= 10,
      },
    ];
  }, [earnedMissionIds, recentLogs, visitedCategories.length, totalPlays]);

  const unlockedTrophyCount = trophies.filter((t) => t.unlocked).length;

  return (
    <main className="mx-auto max-w-5xl space-y-8 px-4 py-8 text-slate-100">
      {/* 가상 공간 쇼룸 헤더 */}
      <section
        className={`rounded-3xl border border-slate-800 bg-gradient-to-br ${activeTheme.gradientClass} p-6 sm:p-8`}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-xl space-y-2">
            <p
              className={`text-xs font-bold tracking-widest uppercase ${activeTheme.accentTextClass}`}
            >
              MY VIRTUAL SPACE · MUSEUM
            </p>
            <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
              나만의 가상 공간 — {activeTheme.name}
            </h1>
            <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
              {activeTheme.tagline}
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {ROOM_THEMES.map((theme) => {
              const selected = theme.id === themeId;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => handleSelectTheme(theme.id)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                    selected
                      ? 'bg-white text-slate-950'
                      : 'border border-slate-700/80 bg-slate-950/60 text-slate-300 hover:bg-slate-900'
                  }`}
                >
                  {theme.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* 공간 채움 지표 */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-4">
            <div className="text-xs text-slate-400">전시된 뱃지</div>
            <div className="mt-1 font-mono text-xl font-bold text-white">
              {hydrated ? `${unlockedTrophyCount} / ${trophies.length}` : '-'}
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-4">
            <div className="text-xs text-slate-400">보관된 활동 조각</div>
            <div className="mt-1 font-mono text-xl font-bold text-white">
              {hydrated ? `${recentLogs.length}종` : '-'}
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-4">
            <div className="text-xs text-slate-400">즐겨찾기 컬렉션</div>
            <div className="mt-1 font-mono text-xl font-bold text-white">
              {hydrated ? `${favorites.length}개` : '-'}
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-4">
            <div className="text-xs text-slate-400">미션 올클리어</div>
            <div className="mt-1 font-mono text-xl font-bold text-white">
              {hydrated ? `${clearedDaysCount}일` : '-'}
            </div>
          </div>
        </div>
      </section>

      {/* 1. 미션 & 업적 뱃지 진열장 */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-white">획득 뱃지 진열장</h2>
            <p className="text-xs text-slate-400">
              오늘의 미션과 카테고리 탐험으로 모은 뱃지가 전시됩니다.
            </p>
          </div>
          <Link
            href="/mission"
            className="text-xs font-semibold text-emerald-400 hover:underline"
          >
            오늘의 미션 확인 →
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {trophies.map((trophy) => (
            <article
              key={trophy.id}
              className={`rounded-2xl border p-4 transition ${
                trophy.unlocked
                  ? activeTheme.badgeBgClass
                  : 'border-slate-800/80 bg-slate-900/40'
              }`}
            >
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-mono text-slate-400">{trophy.source}</span>
                <span className="font-bold">
                  {trophy.unlocked ? '획득 완료' : '미획득'}
                </span>
              </div>
              <h3 className="mt-2 text-base font-bold text-white">
                {trophy.title}
              </h3>
              <p className="mt-1 text-xs text-slate-300">
                {trophy.conditionText}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* 2. 나만의 심심함 박물관 (활동 결과물 쇼케이스) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-white">심심함 박물관 전시품</h2>
            <p className="text-xs text-slate-400">
              최근 즐긴 활동과 최고 기록이 전시 카드 형태로 진열됩니다.
            </p>
          </div>
          <Link
            href="/history"
            className="text-xs font-semibold text-sky-400 hover:underline"
          >
            전체 기록 보기 →
          </Link>
        </div>

        {!hydrated ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 text-xs text-slate-400">
            전시품을 불러오는 중입니다...
          </div>
        ) : recentLogs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-8 text-center">
            <p className="text-sm font-semibold text-slate-200">
              아직 진열된 전시품이 없습니다.
            </p>
            <p className="mt-1 text-xs text-slate-400">
              첫 활동을 완료하면 이곳에 나만의 기록 카드가 전시됩니다.
            </p>
            <Link
              href="/"
              className="mt-4 inline-block rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300"
            >
              심심함 탈출하러 가기
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recentLogs.slice(0, 6).map((item) => {
              const isFav = favorites.includes(item.slug);
              return (
                <article
                  key={item.slug}
                  className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/70 p-5"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="rounded bg-slate-800 px-2 py-0.5 text-slate-300">
                        {item.category}
                      </span>
                      {isFav && (
                        <span className="font-semibold text-amber-300">
                          ★ 소장품
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-bold text-white">{item.title}</h3>

                    <dl className="space-y-1 pt-1 font-mono text-xs text-slate-300">
                      <div className="flex justify-between">
                        <dt className="text-slate-400">체험 횟수</dt>
                        <dd>{item.count}회</dd>
                      </div>
                      {typeof item.bestScore === 'number' && (
                        <div className="flex justify-between text-emerald-300">
                          <dt>최고 기록</dt>
                          <dd>{item.bestScore} ms</dd>
                        </div>
                      )}
                    </dl>
                  </div>

                  <div className="mt-4 pt-2">
                    <Link
                      href={`/play/${item.slug}`}
                      className="block rounded-xl border border-slate-700 bg-slate-950 py-2 text-center text-xs font-semibold text-slate-200 hover:bg-slate-800"
                    >
                      다시 체험하기
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
