'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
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
};

export default function ExplorePage() {
  const { hydrated, favorites, recentLogs, toggleFavorite } = useUserProgress();

  const [keyword, setKeyword] = useState(kept.keyword);
  const [selectedCategory, setSelectedCategory] = useState<'전체' | CategoryType>(
    kept.category
  );
  const [selectedCosts, setSelectedCosts] = useState<CostType[]>(kept.costs);
  const [selectedDurations, setSelectedDurations] = useState<DurationType[]>(kept.durations);
  const [selectedOutputs, setSelectedOutputs] = useState<OutputType[]>(kept.outputs);
  const [selectedStyles, setSelectedStyles] = useState<StyleType[]>(kept.styles);
  const [includeComingSoon, setIncludeComingSoon] = useState<boolean>(kept.soon);
  useEffect(() => {
    Object.assign(kept, { keyword, category: selectedCategory, costs: selectedCosts, durations: selectedDurations, outputs: selectedOutputs, styles: selectedStyles, soon: includeComingSoon });
  });

  const readyCount = useMemo(
    () => CONTENTS.filter((item) => item.isReady).length,
    []
  );

  const filteredContents = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    const named = (item: (typeof CONTENTS)[number]) => `${item.title} ${item.description}`.toLowerCase().includes(q);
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
        const wide = `${item.id} ${item.category} ${item.outputs.join(' ')} ${item.styles.join(' ')}`.toLowerCase();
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

  const activeFilterCount =
    (selectedCategory !== '전체' ? 1 : 0) +
    selectedCosts.length +
    selectedDurations.length +
    selectedOutputs.length +
    selectedStyles.length +
    (includeComingSoon ? 1 : 0) +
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

  const recentSlugSet = useMemo(
    () => new Set(recentLogs.map((log) => log.slug)),
    [recentLogs]
  );

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 text-slate-100">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <p className="text-xs font-bold tracking-wider text-sky-400 uppercase">
            BORED? · CATALOG ({CONTENTS.length} ITEMS)
          </p>
          <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
            콘텐츠 탐색
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            {readyCount === CONTENTS.length
              ? `${CONTENTS.length}개 모두 바로 할 수 있어요`
              : `전체 ${CONTENTS.length}개 중 ${readyCount}개를 바로 할 수 있어요`}{' '}
            · {filteredContents.length}개 표시 중
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {readyCount < CONTENTS.length && (
          <button
            type="button"
            onClick={() => setIncludeComingSoon((prev) => !prev)}
            className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
              includeComingSoon
                ? 'border-amber-400/50 bg-amber-950/30 text-amber-200'
                : 'border-emerald-500/60 bg-emerald-950/40 text-emerald-200'
            }`}
          >
            {includeComingSoon
              ? '준비 중 항목 포함됨'
              : `플레이 가능만 보는 중 · 준비 중 ${CONTENTS.length - readyCount}개 더 보기`}
          </button>
          )}

          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
            >
              필터 초기화 ({activeFilterCount})
            </button>
          )}
        </div>
      </header>

      {/* 카테고리 탭 + 검색 */}
      <section className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {(['전체', ...CATEGORIES] as const).map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? 'bg-sky-400 text-slate-950'
                    : 'border border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <input
          type="search"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="제목, 설명, 키워드로 검색 (예: 섯다, 오목, 추리, 퍼즐)"
          className="w-full rounded-xl border border-slate-800 bg-slate-900/80 px-4 py-2.5 text-sm text-white placeholder-slate-400 focus:border-sky-400 focus:outline-none"
        />
      </section>

      {/* 다중 필터 패널 (비용 / 시간 / 결과물 / 활동 성격) */}
      <section className="grid gap-4 rounded-2xl border border-slate-800 bg-slate-900/50 p-5 md:grid-cols-2">
        {/* 비용: 모두 무료면 고를 필요가 없다 */}
        {CONTENTS.some((c) => c.cost !== '무료') && (
        <div className="space-y-2">
          <h2 className="text-xs font-bold text-slate-300">비용 기준 (다중 선택)</h2>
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
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? 'bg-amber-400 font-bold text-slate-950'
                      : 'border border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  {cost}
                </button>
              );
            })}
          </div>
        </div>
        )}

        {/* 시간 */}
        <div className="space-y-2">
          <h2 className="text-xs font-bold text-slate-300">소요 시간 (다중 선택)</h2>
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
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? 'bg-sky-400 font-bold text-slate-950'
                      : 'border border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  {dur}
                </button>
              );
            })}
          </div>
        </div>

        {/* 결과물 */}
        <div className="space-y-2">
          <h2 className="text-xs font-bold text-slate-300">
            결과물 기준 (선택 항목 모두 포함)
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
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? 'bg-emerald-400 font-bold text-slate-950'
                      : 'border border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  {out}
                </button>
              );
            })}
          </div>
        </div>

        {/* 활동 성격 */}
        <div className="space-y-2">
          <h2 className="text-xs font-bold text-slate-300">
            활동 성격 기준 (선택 항목 모두 포함)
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
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? 'bg-fuchsia-400 font-bold text-slate-950'
                      : 'border border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  {st}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 카탈로그 카드 목록 */}
      {filteredContents.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-10 text-center">
          <p className="text-sm font-semibold text-slate-200">
            조건에 맞는 콘텐츠가 없습니다.
          </p>
          <p className="mt-1 text-xs text-slate-400">
            일부 필터를 해제하거나 준비 중 항목 포함 토글을 켜보세요.
          </p>
          <button
            type="button"
            onClick={resetAllFilters}
            className="mt-4 rounded-xl bg-sky-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-sky-300"
          >
            필터 초기화
          </button>
        </div>
      ) : (
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredContents.map((item) => {
            const isFav = hydrated && favorites.includes(item.slug);
            const isPlayed = hydrated && recentSlugSet.has(item.slug);

            return (
              <article
                key={item.id}
                data-cat={categoryColor(item.category)}
                className={`flex flex-col justify-between rounded-2xl p-5 ${
                  item.isReady
                    ? 'pop bg-slate-900'
                    : 'border-2 border-dashed border-slate-700 bg-slate-950'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-slate-400">
                      #{item.id} · {item.category}
                    </span>

                    <div className="flex items-center gap-1.5">
                      {isPlayed && (
                        <span className="rounded bg-sky-950 px-2 py-0.5 text-[10px] font-semibold text-sky-300">
                          플레이함
                        </span>
                      )}
                      {item.isReady ? (
                        <span className="rounded bg-emerald-950 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                          바로 가능
                        </span>
                      ) : (
                        <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-400">
                          준비 중
                        </span>
                      )}
                    </div>
                  </div>

                  <h3 className="text-base font-bold text-white">{item.title}</h3>
                  <p className="text-xs leading-relaxed text-slate-300">
                    {item.description}
                  </p>

                  <div className="flex flex-wrap gap-1.5 pt-1 font-mono text-[11px] text-slate-400">
                    <span className="rounded bg-slate-950 px-2 py-0.5">
                      {item.duration}
                    </span>
                    <span className="rounded bg-slate-950 px-2 py-0.5">
                      {item.cost}
                    </span>
                    <span className="rounded bg-slate-950 px-2 py-0.5">
                      난이도 {item.difficulty}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1 pt-0.5 text-[11px] text-slate-300">
                    {item.outputs.map((out) => (
                      <span
                        key={out}
                        className="rounded-md border border-slate-800 bg-slate-900 px-2 py-0.5"
                      >
                        #{out}
                      </span>
                    ))}
                    {item.styles.map((st) => (
                      <span
                        key={st}
                        className="rounded-md border border-slate-800/80 bg-slate-950 px-2 py-0.5 text-slate-400"
                      >
                        {st}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
                  <button
                    type="button"
                    onClick={() => toggleFavorite(item.slug)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                      isFav
                        ? 'border-amber-400/60 bg-amber-950/40 text-amber-200'
                        : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {isFav ? '★ 저장됨' : '☆ 즐겨찾기'}
                  </button>

                  {item.isReady ? (
                    <Link
                      href={`/play/${item.slug}`}
                      className="pop-btn rounded-xl bg-sky-400 px-4 py-2 text-xs font-bold text-slate-950 [--sh:#cc2a66]"
                    >
                      시작하기
                    </Link>
                  ) : (
                    <Link
                      href={`/play/${item.slug}`}
                      className="rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-400 hover:text-slate-200"
                    >
                      상세 보기
                    </Link>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
}
