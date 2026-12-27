'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { useUserProgress } from '@/hooks/useUserProgress';
import { categoryColor } from '@/lib/categoryColor';
import { CategoryIcon, shortCategory } from '@/components/CategoryIcon';

type RoomThemeId = 'deep-sea' | 'midnight-study' | 'orbital-station';

interface RoomTheme {
  id: RoomThemeId;
  name: string;
  tagline: string;
  gradientClass: string;
  accentTextClass: string;
  glowClass: string;
  badgeBgClass: string;
  pillActiveClass: string;
}

const ROOM_THEMES: RoomTheme[] = [
  {
    id: 'deep-sea',
    name: '심해 정원',
    tagline: '고요한 수심 아래 나만의 기록과 수집품을 가라앉혀 보관하는 공간',
    gradientClass: 'from-cyan-950/80 via-[#0e1526] to-slate-950',
    accentTextClass: 'text-cyan-300',
    glowClass: 'bg-cyan-400/18',
    badgeBgClass: 'border-cyan-400/35 bg-cyan-400/[0.08]',
    pillActiveClass: 'bg-cyan-300 text-slate-950',
  },
  {
    id: 'midnight-study',
    name: '심야 서재',
    tagline: '추리 노트와 질문 카드, 짧은 실험 기록이 정리된 서재형 아카이브',
    gradientClass: 'from-amber-950/65 via-[#17131d] to-slate-950',
    accentTextClass: 'text-amber-300',
    glowClass: 'bg-amber-400/18',
    badgeBgClass: 'border-amber-400/35 bg-amber-400/[0.08]',
    pillActiveClass: 'bg-amber-300 text-slate-950',
  },
  {
    id: 'orbital-station',
    name: '우주 관측소',
    tagline: '탐험 로그와 반사신경 측정 기록을 띄워 두는 궤도 전시실',
    gradientClass: 'from-indigo-950/80 via-[#121227] to-slate-950',
    accentTextClass: 'text-indigo-300',
    glowClass: 'bg-indigo-400/20',
    badgeBgClass: 'border-indigo-400/35 bg-indigo-400/[0.08]',
    pillActiveClass: 'bg-indigo-300 text-slate-950',
  },
];

function RoomBackdrop({ themeId }: { themeId: RoomThemeId }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 800 320"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-40"
    >
      {themeId === 'deep-sea' && (
        <g fill="none" stroke="#38bdf8">
          <circle cx="670" cy="80" r="90" strokeOpacity="0.14" strokeWidth="1.5" />
          <circle cx="670" cy="80" r="140" strokeOpacity="0.08" strokeWidth="1" />
          <circle cx="130" cy="240" r="18" strokeOpacity="0.22" />
          <circle cx="165" cy="200" r="8" strokeOpacity="0.25" />
          <circle cx="620" cy="230" r="12" strokeOpacity="0.2" />
          <path d="M0 265 Q200 230 400 265 T800 255" strokeOpacity="0.18" strokeWidth="1.5" />
          <path d="M0 290 Q200 255 400 290 T800 280" strokeOpacity="0.1" strokeWidth="1.5" />
        </g>
      )}
      {themeId === 'midnight-study' && (
        <g fill="none" stroke="#ffc93c">
          <path d="M520 0v320M600 0v320M680 0v320M440 80h360M440 160h360M440 240h360" strokeOpacity="0.09" />
          <circle cx="640" cy="95" r="72" strokeOpacity="0.18" strokeDasharray="4 6" />
          <circle cx="640" cy="95" r="24" strokeOpacity="0.25" />
        </g>
      )}
      {themeId === 'orbital-station' && (
        <g fill="none" stroke="#a78bfa">
          <ellipse cx="640" cy="140" rx="190" ry="62" transform="rotate(-14 640 140)" strokeOpacity="0.22" />
          <ellipse cx="640" cy="140" rx="125" ry="38" transform="rotate(-14 640 140)" strokeOpacity="0.14" strokeDasharray="5 5" />
          <circle cx="640" cy="140" r="26" fill="#a78bfa" fillOpacity="0.14" strokeOpacity="0.3" />
          <circle cx="140" cy="70" r="2" fill="#fff" fillOpacity="0.5" stroke="none" />
          <circle cx="290" cy="45" r="1.5" fill="#fff" fillOpacity="0.4" stroke="none" />
          <circle cx="470" cy="60" r="2" fill="#fff" fillOpacity="0.5" stroke="none" />
          <circle cx="720" cy="50" r="2" fill="#fff" fillOpacity="0.45" stroke="none" />
        </g>
      )}
    </svg>
  );
}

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
    <main className="app-page mx-auto max-w-5xl space-y-8 px-4 py-6 text-ink sm:py-8">
      {/* 가상 공간 쇼룸 헤더 */}
      <section
        className={`relative overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br ${activeTheme.gradientClass} p-6 shadow-[0_20px_50px_-24px_rgba(0,0,0,0.85)] sm:p-8`}
      >
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -top-24 -right-12 h-64 w-64 rounded-full blur-3xl ${activeTheme.glowClass}`}
        />
        <RoomBackdrop themeId={themeId} />

        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-xl space-y-2">
            <p
              className={`font-mono text-xs font-bold tracking-widest uppercase ${activeTheme.accentTextClass}`}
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

          {/* 테마 선택 독 */}
          <div className="flex flex-wrap gap-1 rounded-2xl border border-white/10 bg-slate-950/75 p-1 backdrop-blur-md">
            {ROOM_THEMES.map((theme) => {
              const selected = theme.id === themeId;
              return (
                <button
                  key={theme.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => handleSelectTheme(theme.id)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    selected
                      ? theme.pillActiveClass
                      : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  {theme.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* 공간 채움 지표 */}
        <div className="relative mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-white/[0.08] bg-slate-950/70 p-4 backdrop-blur-sm">
            <div className="text-xs text-slate-400">전시된 뱃지</div>
            <div className="mt-1 font-mono text-2xl font-bold text-white">
              {hydrated ? `${unlockedTrophyCount} / ${trophies.length}` : '-'}
            </div>
          </div>
          <div className="rounded-2xl border border-white/[0.08] bg-slate-950/70 p-4 backdrop-blur-sm">
            <div className="text-xs text-slate-400">보관된 활동 조각</div>
            <div className="mt-1 font-mono text-2xl font-bold text-white">
              {hydrated ? `${recentLogs.length}종` : '-'}
            </div>
          </div>
          <div className="rounded-2xl border border-white/[0.08] bg-slate-950/70 p-4 backdrop-blur-sm">
            <div className="text-xs text-slate-400">즐겨찾기 컬렉션</div>
            <div className="mt-1 font-mono text-2xl font-bold text-white">
              {hydrated ? `${favorites.length}개` : '-'}
            </div>
          </div>
          <div className="rounded-2xl border border-white/[0.08] bg-slate-950/70 p-4 backdrop-blur-sm">
            <div className="text-xs text-slate-400">미션 올클리어</div>
            <div className="mt-1 font-mono text-2xl font-bold text-white">
              {hydrated ? `${clearedDaysCount}일` : '-'}
            </div>
          </div>
        </div>
      </section>

      {/* 1. 미션 & 업적 뱃지 진열장 */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
              TROPHY CASE
            </p>
            <h2 className="mt-0.5 text-xl font-extrabold text-white">
              획득 뱃지 진열장
            </h2>
          </div>
          <Link
            href="/mission"
            className="text-xs font-semibold text-emerald-400 hover:underline"
          >
            오늘의 미션 확인 →
          </Link>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {trophies.map((trophy) => (
            <article
              key={trophy.id}
              className={`rounded-2xl border p-4 transition-all ${
                trophy.unlocked
                  ? `${activeTheme.badgeBgClass} shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]`
                  : 'border-white/[0.06] bg-slate-900/40 opacity-75'
              }`}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                    trophy.unlocked
                      ? 'border-white/20 bg-white/10 text-amber-300'
                      : 'border-white/[0.06] bg-slate-950 text-slate-600'
                  }`}
                >
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill={trophy.unlocked ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <path d="m12 3 2.6 5.4 6 .9-4.3 4.2 1 6-5.3-2.9-5.3 2.9 1-6L3.4 9.3l6-.9z" />
                  </svg>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-mono text-slate-400">{trophy.source}</span>
                    <span
                      className={`font-bold ${
                        trophy.unlocked ? activeTheme.accentTextClass : 'text-slate-500'
                      }`}
                    >
                      {trophy.unlocked ? '획득 완료' : '잠김'}
                    </span>
                  </div>
                  <h3 className="mt-1 text-base font-bold text-white">
                    {trophy.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-300">
                    {trophy.conditionText}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 2. 나만의 심심함 박물관 (활동 결과물 쇼케이스) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
              MUSEUM EXHIBITS
            </p>
            <h2 className="mt-0.5 text-xl font-extrabold text-white">
              심심함 박물관 전시품
            </h2>
          </div>
          <Link
            href="/history"
            className="text-xs font-semibold text-sky-400 hover:underline"
          >
            전체 기록 보기 →
          </Link>
        </div>

        {!hydrated ? (
          <div className="surface rounded-2xl p-6 text-xs text-slate-400">
            전시품을 불러오는 중입니다...
          </div>
        ) : recentLogs.length === 0 ? (
          <div className="surface rounded-3xl border-dashed p-10 text-center">
            <p className="text-base font-bold text-white">
              아직 진열된 전시품이 없어요.
            </p>
            <p className="mt-1.5 text-xs text-slate-400">
              첫 활동을 완료하면 이곳에 나만의 기록 카드가 전시됩니다.
            </p>
            <Link
              href="/"
              className="pop-btn mt-5 inline-flex items-center rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-bold text-slate-950 [--sh:#b88200]"
            >
              심심함 탈출하러 가기 →
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recentLogs.slice(0, 6).map((item) => {
              const isFav = favorites.includes(item.slug);
              return (
                <article
                  key={item.slug}
                  data-cat={categoryColor(item.category)}
                  className="pop pop-hover flex flex-col justify-between rounded-2xl p-5"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="cat-pill inline-flex items-center gap-1 rounded-lg px-2 py-0.5 font-bold">
                        <CategoryIcon category={item.category} className="h-3 w-3" />
                        <span>{shortCategory(item.category)}</span>
                      </span>
                      {isFav && (
                        <span className="font-bold text-amber-300">★ 소장품</span>
                      )}
                    </div>

                    <h3 className="text-base font-bold text-white">{item.title}</h3>

                    <dl className="space-y-1.5 rounded-xl border border-white/[0.06] bg-slate-950/75 p-3 font-mono text-xs text-slate-300">
                      <div className="flex justify-between">
                        <dt className="text-slate-400">체험 횟수</dt>
                        <dd className="font-bold text-white">{item.count}회</dd>
                      </div>
                      {typeof item.bestScore === 'number' && (
                        <div className="flex justify-between text-emerald-300">
                          <dt>최고 기록</dt>
                          <dd className="font-bold">{item.bestScore} ms</dd>
                        </div>
                      )}
                    </dl>
                  </div>

                  <div className="mt-4 pt-1">
                    <Link
                      href={`/play/${item.slug}`}
                      className="block rounded-xl bg-white/[0.08] py-2.5 text-center text-xs font-bold text-white transition hover:bg-[var(--c)] hover:text-slate-950"
                    >
                      다시 체험하기 →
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
