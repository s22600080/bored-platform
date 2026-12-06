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
}

export default function EscapeButton({ pool }: EscapeButtonProps) {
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

  return (
    <div className="flex w-full max-w-xs flex-col items-center gap-3">
      <button
        ref={buttonRef}
        type="button"
        data-nofx
        disabled={going}
        onClick={handleClick}
        className="pop-btn font-display w-full rounded-2xl bg-amber-400 px-8 py-4 text-2xl text-slate-950 [--sh:#c98f00]"
      >
        심심함 탈출 버튼
      </button>
      <span className="text-center text-xs text-slate-300" aria-live="polite">
        {lastTitle
          ? `갑니다! → ${lastTitle}`
          : '안 해본 카테고리와 최근에 안 한 활동을 우선 추천'}
      </span>
    </div>
  );
}
