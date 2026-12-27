'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { ContentItem } from '@/data/contents';
import { useUserProgress } from '@/hooks/useUserProgress';
import { burstFrom, fx, vibrate } from '@/lib/feedback';

/**
 * 가중치 추천: 무료·준비 완료 항목 중 최근 3개는 피하고,
 * 아직 안 가본 카테고리에는 3배 가중치를 준다.
 */
export function pickWeightedContent(
  pool: ContentItem[],
  recentSlugs: string[],
  visitedCategories: string[]
): ContentItem | null {
  if (pool.length === 0) return null;

  const recent = new Set(recentSlugs.slice(0, 3));
  const visited = new Set(visitedCategories);

  const fresh = pool.filter((item) => !recent.has(item.slug));
  const candidates = fresh.length > 0 ? fresh : pool;

  const weighted = candidates.map((item) => ({
    item,
    weight: visited.has(item.category) ? 1 : 3,
  }));

  const total = weighted.reduce((sum, w) => sum + w.weight, 0);
  let cursor = Math.random() * total;
  for (const entry of weighted) {
    cursor -= entry.weight;
    if (cursor <= 0) return entry.item;
  }
  return weighted[weighted.length - 1].item;
}

interface EscapeButtonProps {
  pool: ContentItem[];
  compact?: boolean;
  label?: string;
}

export default function EscapeButton({
  pool,
  compact = false,
  label = '심심함 탈출 버튼',
}: EscapeButtonProps) {
  const router = useRouter();
  const { recentLogs, visitedCategories } = useUserProgress();
  const [lastTitle, setLastTitle] = useState<string | null>(null);
  const [going, setGoing] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const handleClick = () => {
    if (going) return;
    const picked = pickWeightedContent(
      pool,
      recentLogs.map((log) => log.slug),
      visitedCategories
    );
    if (!picked) return;

    setLastTitle(picked.title);
    setGoing(true);
    // 누르는 맛: 소리 + 진동 + 폭죽을 보여 준 뒤 이동
    fx.whoosh();
    vibrate([15, 30, 25]);
    if (buttonRef.current) burstFrom(buttonRef.current, 26);
    timer.current = window.setTimeout(() => router.push(`/play/${picked.slug}`), 380);
  };

  if (compact) {
    return (
      <button
        ref={buttonRef}
        type="button"
        data-nofx
        disabled={going}
        onClick={handleClick}
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-ink bg-limepop px-4 py-2 text-sm font-bold text-ink shadow-[2px_2px_0_#211d25] hover:bg-[#e6ff9f]"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5" />
        </svg>
        <span>{lastTitle ? `→ ${lastTitle}` : label}</span>
      </button>
    );
  }

  return (
    <div className="flex w-full flex-col gap-2.5 sm:max-w-sm">
      <button
        ref={buttonRef}
        type="button"
        data-nofx
        disabled={going}
        onClick={handleClick}
        className="pop-btn group flex min-h-14 w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-b from-amber-300 to-amber-400 px-7 py-3.5 text-lg font-extrabold text-slate-950 [--sh:#b88200]"
      >
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5 shrink-0 transition-transform duration-200 group-hover:rotate-12"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M13 2 3 14h9l-1 8 10-12h-9z" />
        </svg>
        <span>{label}</span>
      </button>
      <span className="text-xs text-slate-400" aria-live="polite">
        {lastTitle
          ? `출발합니다 → ${lastTitle}`
          : '안 해본 카테고리와 최근에 안 한 활동을 우선 골라 바로 열어요'}
      </span>
    </div>
  );
}
