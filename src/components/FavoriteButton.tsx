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
      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
        isFav
          ? 'border-amber-400/60 bg-amber-950/40 text-amber-200'
          : 'border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800'
      }`}
    >
      {isFav ? '★ 즐겨찾기됨' : '☆ 즐겨찾기'}
    </button>
  );
}
