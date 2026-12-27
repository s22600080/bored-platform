'use client';

import { useRouter } from 'next/navigation';
import { CONTENTS } from '@/data/contents';
import { useUserProgress } from '@/hooks/useUserProgress';
import { pickWeightedContent } from '@/components/EscapeButton';
import { fx, vibrate } from '@/lib/feedback';

export default function NextRandomButton({ currentSlug }: { currentSlug: string }) {
  const router = useRouter();
  const { recentLogs, visitedCategories } = useUserProgress();

  const handleNext = () => {
    const pool = CONTENTS.filter((c) => c.isReady && c.slug !== currentSlug);
    const picked = pickWeightedContent(
      pool,
      [currentSlug, ...recentLogs.map((l) => l.slug)],
      visitedCategories
    );
    if (!picked) return;
    fx.whoosh();
    vibrate([10, 20]);
    router.push(`/play/${picked.slug}`);
  };

  return (
    <button
      type="button"
      data-nofx
      onClick={handleNext}
      className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-400/12 px-3.5 py-2 text-xs font-bold text-amber-300 transition hover:border-amber-400/60 hover:bg-amber-400/20"
    >
      <svg
        viewBox="0 0 24 24"
        className="h-3.5 w-3.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5" />
      </svg>
      <span>다른 게임</span>
    </button>
  );
}
