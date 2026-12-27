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
      className="inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-full border-2 border-ink bg-limepop px-3.5 py-2 text-sm font-bold text-ink shadow-[3px_3px_0_#211d25] transition hover:bg-[#e6ff9f]"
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
