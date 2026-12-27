'use client';

import { useUserProgress } from '@/hooks/useUserProgress';

export default function FavoriteButton({ slug }: { slug: string }) {
  const { hydrated, favorites, toggleFavorite } = useUserProgress();
  const isFav = hydrated && favorites.includes(slug);

  return (
    <button
      type="button"
      aria-pressed={isFav}
      onClick={() => toggleFavorite(slug)}
      className={`inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-full border-2 border-ink px-3.5 py-2 text-sm font-semibold shadow-[3px_3px_0_#211d25] transition ${
        isFav
          ? 'border-ink bg-limepop text-[#5935ad]'
          : 'border-ink bg-paper text-[#514759] hover:border-ink hover:text-ink'
      }`}
    >
      <svg
        viewBox="0 0 24 24"
        className="h-4 w-4"
        fill={isFav ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden="true"
      >
        <path d="m12 3 2.7 5.5 6 .9-4.3 4.2 1 6-5.4-2.8-5.4 2.8 1-6L3.3 9.4l6-.9z" />
      </svg>
      <span>{isFav ? '즐겨찾기됨' : '즐겨찾기'}</span>
    </button>
  );
}
