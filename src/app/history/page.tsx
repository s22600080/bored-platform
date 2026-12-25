'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { useUserProgress, localDateKey } from '@/hooks/useUserProgress';
import { saveUrl } from '@/lib/app';
import { CONTENTS } from '@/data/contents';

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
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 text-slate-100">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <p className="text-xs font-semibold tracking-wider text-amber-400 uppercase">
            BORED? · MY LOGS
          </p>
          <h1 className="mt-1 text-2xl font-bold text-white">나의 기록</h1>
          <p className="mt-1 text-xs text-slate-400">
            이 기기에 저장된 최근 이용 내역, 즐겨찾기, 방문 카테고리입니다.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/explore"
            className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
          >
            콘텐츠 탐색
          </Link>
          <button
            type="button"
            onClick={handleClear}
            disabled={!hydrated || (recentLogs.length === 0 && favorites.length === 0)}
            className="rounded-xl border border-rose-900/70 bg-rose-950/40 px-3.5 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-950/70 disabled:cursor-not-allowed disabled:opacity-40"
          >
            기록 초기화
          </button>
        </div>
      </header>

      {warning && (
        <div
          role="alert"
          className="rounded-2xl border border-amber-500/50 bg-amber-950/40 p-4 text-xs text-amber-100"
        >
          {warning}
        </div>
      )}

      {(notice || canUndo) && (
        <div
          role={notice && !notice.ok ? 'alert' : 'status'}
          className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 text-xs ${
            notice && !notice.ok
              ? 'border-rose-500/60 bg-rose-950/40 text-rose-100'
              : 'border-emerald-600/50 bg-emerald-950/30 text-emerald-100'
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
              className="rounded-lg border border-emerald-400/60 px-3 py-1.5 font-semibold hover:bg-emerald-900/50"
            >
              되돌리기
            </button>
          )}
        </div>
      )}

      <section className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
        <h2 className="text-base font-bold text-white">백업과 복원</h2>
        <p className="text-xs leading-relaxed text-slate-300">
          기록은 이 기기에만 저장됩니다. 웹과 앱 사이에 옮기려면 &lsquo;웹·앱으로 옮기기&rsquo;를 쓰고,
          오래 보관할 기록은 백업 파일로 남겨 두세요.
        </p>
        <div className="flex flex-wrap gap-2">
          <Link href="/move" className="flex min-h-11 items-center rounded-xl bg-sky-400 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-sky-300">
            웹·앱으로 옮기기
          </Link>
          <button
            type="button"
            onClick={handleExport}
            className="rounded-xl border border-slate-600 bg-slate-950 px-3.5 py-2 text-xs font-semibold text-slate-100 hover:bg-slate-800"
          >
            백업 내보내기
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="rounded-xl border border-slate-600 bg-slate-950 px-3.5 py-2 text-xs font-semibold text-slate-100 hover:bg-slate-800"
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
        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 text-sm text-slate-400">
          저장된 기록을 불러오는 중입니다...
        </div>
      ) : (
        <>
          {/* 요약 지표 */}
          <section className="grid grid-cols-3 gap-3">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
              <div className="text-xs text-slate-400">누적 플레이</div>
              <div className="mt-1 font-mono text-2xl font-bold text-sky-300">
                {totalPlays}회
              </div>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
              <div className="text-xs text-slate-400">즐겨찾기</div>
              <div className="mt-1 font-mono text-2xl font-bold text-amber-300">
                {favorites.length}개
              </div>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
              <div className="text-xs text-slate-400">방문 카테고리</div>
              <div className="mt-1 font-mono text-2xl font-bold text-emerald-300">
                {visitedCategories.length}개
              </div>
            </div>
          </section>

          {/* 방문 카테고리 */}
          <section className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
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
                    className="rounded-xl border border-emerald-700/50 bg-emerald-950/40 px-3 py-1.5 text-xs font-semibold text-emerald-200"
                  >
                    {cat}
                  </span>
                ))}
              </div>
            )}
          </section>

          {/* 즐겨찾기 */}
          <section className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white">즐겨찾기</h2>
              <span className="text-xs text-slate-400">{favorites.length}개 저장됨</span>
            </div>

            {favorites.length === 0 ? (
              <p className="text-xs text-slate-400">
                즐겨찾기한 콘텐츠가 없습니다.
              </p>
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
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/80 p-4"
                    >
                      <div className="min-w-0">
                        <span className="text-[11px] text-amber-300">
                          {meta.category}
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
                        className="shrink-0 rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:bg-slate-800"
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
          <section className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white">최근 이용 기록</h2>
              <span className="text-xs text-slate-400">최대 30개 표시</span>
            </div>

            {recentLogs.length === 0 ? (
              <p className="text-xs text-slate-400">
                최근 플레이 기록이 없습니다. 원하는 콘텐츠를 먼저 실행해 보세요.
              </p>
            ) : (
              <ul className="divide-y divide-slate-800/80">
                {recentLogs.map((entry) => {
                  const isFav = favorites.includes(entry.slug);
                  return (
                    <li
                      key={entry.slug}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/play/${entry.slug}`}
                            className="text-sm font-bold text-white hover:text-sky-300"
                          >
                            {entry.title}
                          </Link>
                          <span className="rounded bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
                            {entry.category}
                          </span>
                        </div>
                        <div className="mt-1 flex flex-wrap gap-3 font-mono text-xs text-slate-400">
                          <span>최근: {formatPlayedAt(entry.playedAt)}</span>
                          <span>횟수: {entry.count}회</span>
                          {typeof entry.bestScore === 'number' && (
                            <span className="text-emerald-300">
                              최고 기록: {entry.bestScore} ms
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleFavorite(entry.slug)}
                          className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                            isFav
                              ? 'border-amber-400/60 bg-amber-950/40 text-amber-200'
                              : 'border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          {isFav ? '★ 즐겨찾기됨' : '☆ 즐겨찾기'}
                        </button>
                        <Link
                          href={`/play/${entry.slug}`}
                          className="rounded-lg bg-sky-400 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-sky-300"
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
        <Link href="/privacy" className="inline-flex min-h-11 items-center text-slate-300 underline">
          개인정보처리방침
        </Link>
      </p>
    </main>
  );
}
