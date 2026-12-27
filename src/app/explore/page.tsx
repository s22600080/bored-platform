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
    <main className="paper-page mx-auto max-w-[1200px] space-y-6 px-5 py-7 text-ink sm:px-8 sm:py-10 lg:px-10">
      {/* 상단 라이브러리 헤더 */}
      <header className="rounded-[18px] border-2 border-ink bg-[#ede8ff] p-5 shadow-[4px_4px_0_#211d25] sm:p-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="font-mono text-xs font-bold tracking-widest text-[#5935ad] uppercase">
              ARCADE CATALOG · {CONTENTS.length} ITEMS
            </p>
            <h1 className="text-3xl font-black text-ink sm:text-5xl">
              놀거리 탐색
            </h1>
            <p className="text-sm text-[#494154]">
              {readyCount === CONTENTS.length
                ? `${CONTENTS.length}개 모두 무료로 바로 즐길 수 있어요`
                : `전체 ${CONTENTS.length}개 중 ${readyCount}개를 바로 할 수 있어요`}{' '}
              · 현재 <strong className="text-ink">{filteredContents.length}개</strong> 표시 중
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
                className={`min-h-11 rounded-md border px-3.5 py-2 text-sm font-semibold transition ${
                  includeComingSoon
                    ? 'border-ink bg-ink text-paper'
                    : 'border-ink bg-paper text-ink hover:bg-white'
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
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#494154]"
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
              aria-label="놀거리 검색"
            placeholder="제목, 설명, 키워드 검색 (예: 오목, 추리, 스도쿠)"
              className="min-h-11 w-full rounded-md border border-ink bg-paper py-2.5 pr-12 pl-10 text-sm text-ink placeholder:text-[#65566f]"
            />
            {keyword && (
              <button
                type="button"
                onClick={() => setKeyword('')}
                aria-label="검색어 지우기"
                className="absolute top-1/2 right-0 flex size-11 -translate-y-1/2 items-center justify-center rounded-md text-ink hover:bg-[#dfd0ff]"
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
              className={`inline-flex min-h-11 items-center gap-2 rounded-md border px-4 py-2 text-sm font-bold transition ${
                filtersOpen || advancedFilterCount > 0
                  ? 'border-ink bg-ink text-paper'
                  : 'border-ink bg-paper text-ink hover:bg-white'
              }`}
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M4 6h16M7 12h10M10 18h4" />
              </svg>
              <span>세부 필터</span>
              {advancedFilterCount > 0 && (
                <span className="rounded-full bg-limepop px-1.5 py-0.5 font-mono text-xs leading-none font-bold text-ink">
                  {advancedFilterCount}
                </span>
              )}
            </button>

            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="min-h-11 rounded-md border border-ink bg-paper px-3.5 py-2 text-sm font-semibold text-ink transition hover:bg-white"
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
                className={`inline-flex min-h-11 items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-semibold transition ${
                  active
                    ? isAll
                      ? 'border-ink bg-ink text-paper'
                      : 'border-ink bg-ink text-paper'
                    : 'border-ink bg-paper text-ink hover:bg-white'
                }`}
              >
                {!isAll && (
                  <CategoryIcon
                    category={cat}
                    className="size-4"
                  />
                )}
                <span>{isAll ? '전체' : shortCategory(cat)}</span>
                <span
                  className={`font-mono text-xs ${
                    active ? 'text-paper' : 'text-[#494154]'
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
          <div className="mt-4 grid gap-4 rounded-md border border-ink bg-[#fffdf6] p-4 md:grid-cols-3">
            {CONTENTS.some((c) => c.cost !== '무료') && (
              <div className="space-y-2">
                <h2 className="text-sm font-bold text-ink">
                  비용 기준
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {COSTS.map((cost) => {
                    const active = selectedCosts.includes(cost);
                    return (
                      <button
                        key={cost}
                        aria-pressed={active}
                        type="button"
                        onClick={() =>
                          setSelectedCosts((prev) => toggleInArray(prev, cost))
                        }
                        className={`min-h-11 rounded-md border border-ink px-2.5 py-1.5 text-sm font-semibold transition ${
                          active
                            ? 'bg-ink text-paper'
                            : 'bg-paper text-ink hover:bg-[#ede8ff]'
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
              <h2 className="text-sm font-bold text-ink">
                소요 시간
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {DURATIONS.map((dur) => {
                  const active = selectedDurations.includes(dur);
                  return (
                    <button
                      key={dur}
                      aria-pressed={active}
                      type="button"
                      onClick={() =>
                        setSelectedDurations((prev) => toggleInArray(prev, dur))
                      }
                      className={`min-h-11 rounded-md border border-ink px-2.5 py-1.5 text-sm font-semibold transition ${
                        active
                          ? 'bg-ink text-paper'
                          : 'bg-paper text-ink hover:bg-[#ede8ff]'
                      }`}
                    >
                      {dur}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="text-sm font-bold text-ink">
                결과물 (모두 포함)
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {OUTPUTS.map((out) => {
                  const active = selectedOutputs.includes(out);
                  return (
                    <button
                      key={out}
                      aria-pressed={active}
                      type="button"
                      onClick={() =>
                        setSelectedOutputs((prev) => toggleInArray(prev, out))
                      }
                      className={`min-h-11 rounded-md border border-ink px-2.5 py-1.5 text-sm font-semibold transition ${
                        active
                          ? 'bg-ink text-paper'
                          : 'bg-paper text-ink hover:bg-[#ede8ff]'
                      }`}
                    >
                      {out}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="text-sm font-bold text-ink">
                활동 성격 (모두 포함)
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {STYLES.map((st) => {
                  const active = selectedStyles.includes(st);
                  return (
                    <button
                      key={st}
                      aria-pressed={active}
                      type="button"
                      onClick={() =>
                        setSelectedStyles((prev) => toggleInArray(prev, st))
                      }
                      className={`min-h-11 rounded-md border border-ink px-2.5 py-1.5 text-sm font-semibold transition ${
                        active
                          ? 'bg-ink text-paper'
                          : 'bg-paper text-ink hover:bg-[#ede8ff]'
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
        <div className="rounded-xl border border-ink bg-[#fffdf6] p-8 text-center">
          <p className="text-base font-bold text-ink">
            조건에 맞는 콘텐츠를 찾지 못했어요.
          </p>
          <p className="mt-1.5 text-sm text-[#494154]">
            검색어를 조금 줄이거나 세부 필터를 해제해 보세요.
          </p>
          <button
            type="button"
            onClick={resetAllFilters}
            className="mt-5 min-h-11 rounded-md border border-ink bg-limepop px-5 py-2.5 text-sm font-bold text-ink"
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
