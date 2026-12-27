'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { useUserProgress, localDateKey } from '@/hooks/useUserProgress';
import { saveUrl } from '@/lib/app';
import { CONTENTS } from '@/data/contents';
import { categoryColor } from '@/lib/categoryColor';
import { CategoryIcon, shortCategory } from '@/components/CategoryIcon';

interface FavoriteMeta {
  slug: string;
  title: string;
  category: string;
}

const FAVORITE_META_MAP: Record<string, FavoriteMeta> = Object.fromEntries(
  CONTENTS.map((c) => [c.slug, { slug: c.slug, title: c.title, category: c.category }])
);

function formatPlayedAt(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat('ko-KR', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export default function HistoryPage() {
  const {
    hydrated,
    recentLogs,
    favorites,
    visitedCategories,
    toggleFavorite,
    clearProgress,
    undoClear,
    canUndo,
    exportData,
    importData,
    warning,
  } = useUserProgress();

  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleClear = () => {
    if (
      !window.confirm(
        '모든 활동 기록과 즐겨찾기를 지울까요? 지운 직후에는 "되돌리기"로 복구할 수 있습니다.'
      )
    )
      return;
    clearProgress();
    setNotice({ ok: true, text: '기록을 초기화했습니다. 실수였다면 "되돌리기"를 눌러 주세요.' });
  };

  const handleExport = () => {
    const blob = new Blob([exportData()], { type: 'application/json' });
    saveUrl(`bored-backup-${localDateKey()}.json`, URL.createObjectURL(blob));
    setNotice({ ok: true, text: '백업 파일을 만들었습니다.' });
  };

  const handleImportFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!window.confirm('백업 파일의 내용으로 현재 기록을 덮어쓸까요?')) return;
    try {
      const result = importData(await file.text());
      setNotice({ ok: result.ok, text: result.message });
    } catch {
      setNotice({ ok: false, text: '파일을 읽지 못했습니다. 다시 시도해 주세요.' });
    }
  };

  const totalPlays = recentLogs.reduce((sum, item) => sum + item.count, 0);

  return (
    <main className="app-page mx-auto max-w-4xl space-y-6 px-4 py-6 text-ink sm:py-8">
      <header className="surface rounded-3xl p-6 sm:p-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="font-mono text-xs font-bold tracking-wider text-amber-400 uppercase">
              BORED? · MY LOGS
            </p>
            <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
              나의 기록
            </h1>
            <p className="text-xs text-slate-400 sm:text-sm">
              이 기기에 저장된 최근 이용 내역, 즐겨찾기, 방문 카테고리입니다.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/explore"
              className="inline-flex min-h-10 items-center rounded-xl border border-white/10 bg-slate-950/80 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-white/25 hover:text-white"
            >
              콘텐츠 탐색
            </Link>
            <button
              type="button"
              onClick={handleClear}
              disabled={!hydrated || (recentLogs.length === 0 && favorites.length === 0)}
              className="inline-flex min-h-10 items-center rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-40"
            >
              기록 초기화
            </button>
          </div>
        </div>

        {/* 요약 지표 */}
        {hydrated && (
          <div className="mt-6 grid grid-cols-3 gap-3">
            <div className="rounded-2xl border border-white/[0.07] bg-slate-950/75 p-4">
              <div className="text-xs text-slate-400">누적 플레이</div>
              <div className="mt-1 font-mono text-2xl font-bold text-sky-300">
                {totalPlays}회
              </div>
            </div>
            <div className="rounded-2xl border border-white/[0.07] bg-slate-950/75 p-4">
              <div className="text-xs text-slate-400">즐겨찾기</div>
              <div className="mt-1 font-mono text-2xl font-bold text-amber-300">
                {favorites.length}개
              </div>
            </div>
            <div className="rounded-2xl border border-white/[0.07] bg-slate-950/75 p-4">
              <div className="text-xs text-slate-400">방문 카테고리</div>
              <div className="mt-1 font-mono text-2xl font-bold text-emerald-300">
                {visitedCategories.length}개
              </div>
            </div>
          </div>
        )}
      </header>

      {warning && (
        <div
          role="alert"
          className="rounded-2xl border border-amber-400/40 bg-amber-400/10 p-4 text-xs text-amber-100"
        >
          {warning}
        </div>
      )}

      {(notice || canUndo) && (
        <div
          role={notice && !notice.ok ? 'alert' : 'status'}
          className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 text-xs ${
            notice && !notice.ok
              ? 'border-rose-500/40 bg-rose-500/10 text-rose-100'
              : 'border-emerald-400/40 bg-emerald-400/10 text-emerald-100'
          }`}
        >
          <span>{notice?.text ?? '직전 작업을 되돌릴 수 있습니다.'}</span>
          {canUndo && (
            <button
              type="button"
              onClick={() => {
                undoClear();
                setNotice({ ok: true, text: '직전 상태로 되돌렸습니다.' });
              }}
              className="rounded-lg border border-emerald-400/50 bg-emerald-400/15 px-3 py-1.5 font-bold hover:bg-emerald-400/25"
            >
              되돌리기
            </button>
          )}
        </div>
      )}

      {/* 백업과 복원 */}
      <section className="surface space-y-3 rounded-3xl p-5 sm:p-6">
        <div className="space-y-1">
          <h2 className="text-base font-bold text-white">백업과 기기 연동</h2>
          <p className="text-xs leading-relaxed text-slate-400">
            기록은 이 기기에 저장됩니다. 웹과 앱에서 이어 쓰려면 &lsquo;앱과 웹 잇기&rsquo;를 켜고,
            오래 보관할 기록은 백업 파일로 남겨 두세요.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          <Link
            href="/move"
            className="pop-btn inline-flex min-h-10 items-center rounded-xl bg-sky-400 px-4 py-2 text-xs font-bold text-slate-950 [--sh:#0284c7]"
          >
            앱과 웹 잇기
          </Link>
          <button
            type="button"
            onClick={handleExport}
            className="min-h-10 rounded-xl border border-white/12 bg-slate-950/80 px-4 py-2 text-xs font-semibold text-slate-100 transition hover:border-white/25 hover:bg-slate-800"
          >
            백업 내보내기
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-10 rounded-xl border border-white/12 bg-slate-950/80 px-4 py-2 text-xs font-semibold text-slate-100 transition hover:border-white/25 hover:bg-slate-800"
          >
            백업 가져오기
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="sr-only"
            tabIndex={-1}
            aria-label="백업 파일 선택"
          />
        </div>
      </section>

      {!hydrated ? (
        <div className="surface rounded-2xl p-6 text-sm text-slate-400">
          저장된 기록을 불러오는 중입니다...
        </div>
      ) : (
        <>
          {/* 방문 카테고리 */}
          <section className="surface space-y-3 rounded-3xl p-5 sm:p-6">
            <h2 className="text-base font-bold text-white">방문한 카테고리</h2>
            {visitedCategories.length === 0 ? (
              <p className="text-xs text-slate-400">
                아직 방문한 카테고리가 없습니다. 콘텐츠를 실행하면 자동으로 기록됩니다.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {visitedCategories.map((cat) => (
                  <span
                    key={cat}
                    data-cat={categoryColor(cat)}
                    className="cat-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold"
                  >
                    <CategoryIcon category={cat} className="h-3.5 w-3.5" />
                    <span>{cat}</span>
                  </span>
                ))}
              </div>
            )}
          </section>

          {/* 즐겨찾기 */}
          <section className="surface space-y-4 rounded-3xl p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white">즐겨찾기</h2>
              <span className="font-mono text-xs text-slate-400">
                {favorites.length}개 저장됨
              </span>
            </div>

            {favorites.length === 0 ? (
              <p className="text-xs text-slate-400">즐겨찾기한 콘텐츠가 없습니다.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {favorites.map((slug) => {
                  const meta = FAVORITE_META_MAP[slug] ?? {
                    slug,
                    title: slug,
                    category: '콘텐츠',
                  };
                  return (
                    <div
                      key={slug}
                      data-cat={categoryColor(meta.category)}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-slate-950/75 p-4"
                    >
                      <div className="min-w-0">
                        <span className="text-[11px] font-bold text-[var(--c)]">
                          {shortCategory(meta.category)}
                        </span>
                        <Link
                          href={`/play/${meta.slug}`}
                          className="mt-0.5 block truncate text-sm font-bold text-white hover:underline"
                        >
                          {meta.title}
                        </Link>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleFavorite(slug)}
                        className="shrink-0 rounded-lg border border-white/10 px-2.5 py-1 text-xs font-medium text-slate-400 hover:border-white/25 hover:text-white"
                      >
                        해제
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* 최근 이용 기록 */}
          <section className="surface space-y-4 rounded-3xl p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white">최근 이용 기록</h2>
              <span className="font-mono text-xs text-slate-400">최대 30개 표시</span>
            </div>

            {recentLogs.length === 0 ? (
              <p className="text-xs text-slate-400">
                최근 플레이 기록이 없습니다. 원하는 콘텐츠를 먼저 실행해 보세요.
              </p>
            ) : (
              <ul className="divide-y divide-white/[0.06]">
                {recentLogs.map((entry) => {
                  const isFav = favorites.includes(entry.slug);
                  return (
                    <li
                      key={entry.slug}
                      data-cat={categoryColor(entry.category)}
                      className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/play/${entry.slug}`}
                            className="text-sm font-bold text-white hover:text-[var(--c)]"
                          >
                            {entry.title}
                          </Link>
                          <span className="cat-pill rounded-md px-2 py-0.5 text-[10px] font-bold">
                            {shortCategory(entry.category)}
                          </span>
                        </div>
                        <div className="mt-1 flex flex-wrap gap-3 font-mono text-xs text-slate-400">
                          <span>최근 {formatPlayedAt(entry.playedAt)}</span>
                          <span>{entry.count}회</span>
                          {typeof entry.bestScore === 'number' && (
                            <span className="text-emerald-300">
                              최고 {entry.bestScore} ms
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleFavorite(entry.slug)}
                          className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                            isFav
                              ? 'border-amber-400/40 bg-amber-400/12 text-amber-300'
                              : 'border-white/10 bg-slate-950/80 text-slate-400 hover:border-white/25 hover:text-white'
                          }`}
                        >
                          {isFav ? '★ 저장됨' : '☆ 저장'}
                        </button>
                        <Link
                          href={`/play/${entry.slug}`}
                          className="rounded-xl bg-white/[0.08] px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-[var(--c)] hover:text-slate-950"
                        >
                          다시 하기
                        </Link>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      )}

      <p className="text-center text-xs">
        <Link
          href="/privacy"
          className="inline-flex min-h-11 items-center text-slate-400 underline underline-offset-4 hover:text-slate-200"
        >
          개인정보처리방침
        </Link>
      </p>
    </main>
  );
}
