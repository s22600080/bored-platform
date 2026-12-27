'use client';

import React, { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import {
  CATEGORIES,
  CONTENTS,
  COSTS,
  DURATIONS,
  OUTPUTS,
  STYLES,
  CategoryType,
  CostType,
  DurationType,
  OutputType,
  StyleType,
} from '@/data/contents';
import { useUserProgress } from '@/hooks/useUserProgress';
import { categoryColor } from '@/lib/categoryColor';
import { CategoryIcon, shortCategory } from '@/components/CategoryIcon';
import ContentCard from '@/components/ContentCard';
import EscapeButton from '@/components/EscapeButton';

function toggleInArray<T>(list: T[], value: T): T[] {
  return list.includes(value)
    ? list.filter((item) => item !== value)
    : [...list, value];
}

/** 콘텐츠를 열었다가 돌아오면 고르던 목록이 그대로 있게 한다. 새로고침하면 처음부터. */
const kept = {
  keyword: '',
  category: '전체' as '전체' | CategoryType,
  costs: [] as CostType[],
  durations: [] as DurationType[],
  outputs: [] as OutputType[],
  styles: [] as StyleType[],
  soon: false,
  filtersOpen: false,
};

const noopSub = () => () => {};
function readUrlCategory(): CategoryType | null {
  if (typeof window === 'undefined') return null;
  const catParam = new URLSearchParams(window.location.search).get('cat');
  return catParam && (CATEGORIES as string[]).includes(catParam)
    ? (catParam as CategoryType)
    : null;
}

export default function ExplorePage() {
  const { hydrated, favorites, recentLogs, toggleFavorite } = useUserProgress();

  const urlCategory = useSyncExternalStore(noopSub, readUrlCategory, () => null);
  const [keyword, setKeyword] = useState(kept.keyword);
  const [pickedCategory, setPickedCategory] = useState<'전체' | CategoryType | null>(
    null
  );
  const selectedCategory: '전체' | CategoryType =
    pickedCategory ?? urlCategory ?? kept.category;
  const setSelectedCategory = (cat: '전체' | CategoryType) => {
    setPickedCategory(cat);
    if (typeof window !== 'undefined' && window.location.search.includes('cat=')) {
      window.history.replaceState(window.history.state, '', window.location.pathname);
    }
  };
  const [selectedCosts, setSelectedCosts] = useState<CostType[]>(kept.costs);
  const [selectedDurations, setSelectedDurations] = useState<DurationType[]>(kept.durations);
  const [selectedOutputs, setSelectedOutputs] = useState<OutputType[]>(kept.outputs);
  const [selectedStyles, setSelectedStyles] = useState<StyleType[]>(kept.styles);
  const [includeComingSoon, setIncludeComingSoon] = useState<boolean>(kept.soon);
  const [filtersOpen, setFiltersOpen] = useState<boolean>(kept.filtersOpen);

  useEffect(() => {
    Object.assign(kept, {
      keyword,
      category: selectedCategory,
      costs: selectedCosts,
      durations: selectedDurations,
      outputs: selectedOutputs,
      styles: selectedStyles,
      soon: includeComingSoon,
      filtersOpen,
    });
  });

  const readyCount = useMemo(
    () => CONTENTS.filter((item) => item.isReady).length,
    []
  );

  const categoryCountMap = useMemo(() => {
    const map: Record<string, number> = { 전체: CONTENTS.length };
    for (const cat of CATEGORIES) {
      map[cat] = CONTENTS.filter((c) => c.category === cat).length;
    }
    return map;
  }, []);

  const filteredContents = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    const named = (item: (typeof CONTENTS)[number]) =>
      `${item.title} ${item.description}`.toLowerCase().includes(q);
    // 이름과 설명에 있으면 그것만 보여 준다. 분류 이름까지 넓히는 것은 하나도 없을 때뿐이다.
    const byName = CONTENTS.some(named);

    return CONTENTS.filter((item) => {
      if (!includeComingSoon && !item.isReady) return false;

      if (selectedCategory !== '전체' && item.category !== selectedCategory) {
        return false;
      }

      if (selectedCosts.length > 0 && !selectedCosts.includes(item.cost)) {
        return false;
      }

      if (
        selectedDurations.length > 0 &&
        !selectedDurations.includes(item.duration)
      ) {
        return false;
      }

      if (
        selectedOutputs.length > 0 &&
        !selectedOutputs.every((out) => item.outputs.includes(out))
      ) {
        return false;
      }

      if (
        selectedStyles.length > 0 &&
        !selectedStyles.every((st) => item.styles.includes(st))
      ) {
        return false;
      }

      if (q.length > 0) {
        const wide =
          `${item.id} ${item.category} ${item.outputs.join(' ')} ${item.styles.join(' ')}`.toLowerCase();
        if (byName ? !named(item) : !wide.includes(q)) return false;
      }

      return true;
    });
  }, [
    includeComingSoon,
    selectedCategory,
    selectedCosts,
    selectedDurations,
    selectedOutputs,
    selectedStyles,
    keyword,
  ]);

  const advancedFilterCount =
    selectedCosts.length +
    selectedDurations.length +
    selectedOutputs.length +
    selectedStyles.length +
    (includeComingSoon ? 1 : 0);

  const activeFilterCount =
    (selectedCategory !== '전체' ? 1 : 0) +
    advancedFilterCount +
    (keyword.trim() ? 1 : 0);

  const resetAllFilters = () => {
    setKeyword('');
    setSelectedCategory('전체');
    setSelectedCosts([]);
    setSelectedDurations([]);
    setSelectedOutputs([]);
    setSelectedStyles([]);
    setIncludeComingSoon(false);
  };

  const recentCountMap = useMemo(
    () => new Map(recentLogs.map((log) => [log.slug, log.count])),
    [recentLogs]
  );

  const playableFiltered = useMemo(
    () => filteredContents.filter((item) => item.isReady),
    [filteredContents]
  );

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 text-slate-100 sm:py-8">
      {/* 상단 라이브러리 헤더 */}
      <header className="surface rounded-3xl p-5 sm:p-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-bold tracking-wider text-sky-400 uppercase">
              ARCADE CATALOG · {CONTENTS.length} ITEMS
            </p>
            <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
              콘텐츠 탐색
            </h1>
            <p className="text-xs text-slate-400 sm:text-sm">
              {readyCount === CONTENTS.length
                ? `${CONTENTS.length}개 모두 무료로 바로 즐길 수 있어요`
                : `전체 ${CONTENTS.length}개 중 ${readyCount}개를 바로 할 수 있어요`}{' '}
              · 현재 <strong className="text-slate-200">{filteredContents.length}개</strong> 표시 중
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {playableFiltered.length > 0 && (
              <EscapeButton
                pool={playableFiltered}
                compact
                label="이 목록에서 랜덤 뽑기"
              />
            )}
            {readyCount < CONTENTS.length && (
              <button
                type="button"
                onClick={() => setIncludeComingSoon((prev) => !prev)}
                className={`min-h-10 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                  includeComingSoon
                    ? 'border-amber-400/50 bg-amber-400/15 text-amber-200'
                    : 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300'
                }`}
              >
                {includeComingSoon
                  ? '준비 중 포함됨'
                  : `준비 중 ${CONTENTS.length - readyCount}개 더 보기`}
              </button>
            )}
          </div>
        </div>

        {/* 통합 검색 + 세부 필터 토글 바 */}
        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <svg
              viewBox="0 0 24 24"
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" strokeLinecap="round" />
            </svg>
            <input
              type="search"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="제목, 설명, 키워드 검색 (예: 섯다, 오목, 추리, 스도쿠)"
              className="min-h-11 w-full rounded-2xl border border-white/10 bg-slate-950/90 py-2.5 pr-10 pl-10 text-sm text-white placeholder-slate-500 transition focus:border-sky-400/70 focus:outline-none"
            />
            {keyword && (
              <button
                type="button"
                onClick={() => setKeyword('')}
                aria-label="검색어 지우기"
                className="absolute top-1/2 right-2.5 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white"
              >
                ×
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-expanded={filtersOpen}
              onClick={() => setFiltersOpen((prev) => !prev)}
              className={`inline-flex min-h-11 items-center gap-2 rounded-2xl border px-4 py-2 text-xs font-bold transition ${
                filtersOpen || advancedFilterCount > 0
                  ? 'border-sky-400/50 bg-sky-400/15 text-sky-300'
                  : 'border-white/10 bg-slate-950/80 text-slate-300 hover:border-white/25 hover:text-white'
              }`}
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M4 6h16M7 12h10M10 18h4" />
              </svg>
              <span>세부 필터</span>
              {advancedFilterCount > 0 && (
                <span className="rounded-full bg-sky-400 px-1.5 py-0.5 font-mono text-[10px] leading-none font-bold text-slate-950">
                  {advancedFilterCount}
                </span>
              )}
            </button>

            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="min-h-11 rounded-2xl border border-white/10 bg-slate-950/80 px-3.5 py-2 text-xs font-semibold text-slate-300 transition hover:border-white/25 hover:text-white"
              >
                초기화
              </button>
            )}
          </div>
        </div>

        {/* 카테고리 칩 레일 */}
        <div className="mt-4 flex flex-wrap gap-2">
          {(['전체', ...CATEGORIES] as const).map((cat) => {
            const active = selectedCategory === cat;
            const isAll = cat === '전체';
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={active}
                data-cat={isAll ? undefined : categoryColor(cat)}
                onClick={() => setSelectedCategory(cat)}
                className={`inline-flex min-h-9 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? isAll
                      ? 'bg-white text-slate-950 shadow-sm'
                      : 'bg-[var(--c)] text-slate-950 shadow-sm'
                    : 'border border-white/[0.08] bg-slate-950/60 text-slate-300 hover:border-white/20 hover:text-white'
                }`}
              >
                {!isAll && (
                  <CategoryIcon
                    category={cat}
                    className={`h-3.5 w-3.5 ${active ? 'text-slate-950' : 'text-[var(--c)]'}`}
                  />
                )}
                <span>{isAll ? '전체' : shortCategory(cat)}</span>
                <span
                  className={`font-mono text-[10px] ${
                    active ? 'text-slate-950/70' : 'text-slate-500'
                  }`}
                >
                  {categoryCountMap[cat]}
                </span>
              </button>
            );
          })}
        </div>

        {/* 접이식 세부 필터 패널 (시간 / 결과물 / 활동 성격) */}
        {filtersOpen && (
          <div className="mt-4 grid gap-4 rounded-2xl border border-white/[0.08] bg-slate-950/70 p-4 md:grid-cols-3">
            {CONTENTS.some((c) => c.cost !== '무료') && (
              <div className="space-y-2">
                <h2 className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                  비용 기준
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {COSTS.map((cost) => {
                    const active = selectedCosts.includes(cost);
                    return (
                      <button
                        key={cost}
                        type="button"
                        onClick={() =>
                          setSelectedCosts((prev) => toggleInArray(prev, cost))
                        }
                        className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                          active
                            ? 'bg-amber-400 text-slate-950'
                            : 'border border-white/[0.08] bg-slate-900 text-slate-300 hover:border-white/20'
                        }`}
                      >
                        {cost}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <h2 className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                소요 시간
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {DURATIONS.map((dur) => {
                  const active = selectedDurations.includes(dur);
                  return (
                    <button
                      key={dur}
                      type="button"
                      onClick={() =>
                        setSelectedDurations((prev) => toggleInArray(prev, dur))
                      }
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                        active
                          ? 'bg-sky-400 text-slate-950'
                          : 'border border-white/[0.08] bg-slate-900 text-slate-300 hover:border-white/20'
                      }`}
                    >
                      {dur}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                결과물 (모두 포함)
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {OUTPUTS.map((out) => {
                  const active = selectedOutputs.includes(out);
                  return (
                    <button
                      key={out}
                      type="button"
                      onClick={() =>
                        setSelectedOutputs((prev) => toggleInArray(prev, out))
                      }
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                        active
                          ? 'bg-emerald-400 text-slate-950'
                          : 'border border-white/[0.08] bg-slate-900 text-slate-300 hover:border-white/20'
                      }`}
                    >
                      {out}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                활동 성격 (모두 포함)
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {STYLES.map((st) => {
                  const active = selectedStyles.includes(st);
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() =>
                        setSelectedStyles((prev) => toggleInArray(prev, st))
                      }
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                        active
                          ? 'bg-amber-400 text-slate-950'
                          : 'border border-white/[0.08] bg-slate-900 text-slate-300 hover:border-white/20'
                      }`}
                    >
                      {st}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* 카탈로그 그리드 */}
      {filteredContents.length === 0 ? (
        <div className="surface rounded-3xl p-12 text-center">
          <p className="text-base font-bold text-white">
            조건에 맞는 콘텐츠를 찾지 못했어요.
          </p>
          <p className="mt-1.5 text-xs text-slate-400">
            검색어를 조금 줄이거나 세부 필터를 해제해 보세요.
          </p>
          <button
            type="button"
            onClick={resetAllFilters}
            className="pop-btn mt-5 rounded-xl bg-sky-400 px-5 py-2.5 text-xs font-bold text-slate-950 [--sh:#0284c7]"
          >
            모든 필터 초기화
          </button>
        </div>
      ) : (
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredContents.map((item) => (
            <ContentCard
              key={item.id}
              item={item}
              showNumber
              playCount={hydrated ? (recentCountMap.get(item.slug) ?? 0) : 0}
              isFavorite={hydrated && favorites.includes(item.slug)}
              onToggleFavorite={toggleFavorite}
            />
          ))}
        </section>
      )}
    </main>
  );
}
