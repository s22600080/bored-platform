import Link from 'next/link';
import type { ContentItem, DifficultyType } from '@/data/contents';
import { categoryColor } from '@/lib/categoryColor';
import { CategoryIcon, shortCategory } from '@/components/CategoryIcon';

interface ContentCardProps {
  item: ContentItem;
  isNewCategory?: boolean;
  playCount?: number;
  isFavorite?: boolean;
  onToggleFavorite?: (slug: string) => void;
  showNumber?: boolean;
}

const DIFFICULTY_LEVEL: Record<DifficultyType, number> = {
  낮음: 1,
  보통: 2,
  중간: 2,
  높음: 3,
};

/** 콘텐츠 카드: 카테고리 시그니처 컬러 + 아이콘 + 핵심 메타데이터 */
export default function ContentCard({
  item,
  isNewCategory = false,
  playCount = 0,
  isFavorite,
  onToggleFavorite,
  showNumber = false,
}: ContentCardProps) {
  const level = DIFFICULTY_LEVEL[item.difficulty] ?? 1;

  return (
    <article
      data-cat={categoryColor(item.category)}
      className={`group flex flex-col justify-between rounded-2xl p-5 ${
        item.isReady
          ? 'pop pop-hover'
          : 'border border-dashed border-slate-700 bg-slate-950/60'
      }`}
    >
      <div className="space-y-3">
        {/* 상단: 카테고리 뱃지 + 소요시간/상태 */}
        <div className="flex items-center justify-between gap-2">
          <span className="cat-pill inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold">
            <CategoryIcon category={item.category} className="h-3.5 w-3.5 shrink-0" />
            <span>{shortCategory(item.category)}</span>
          </span>

          <div className="flex items-center gap-1.5 text-[11px]">
            {isNewCategory && (
              <span className="rounded-md border border-emerald-400/35 bg-emerald-400/15 px-2 py-0.5 font-bold text-emerald-300">
                NEW
              </span>
            )}
            {playCount > 0 && (
              <span className="rounded-md bg-white/[0.06] px-2 py-0.5 font-mono text-slate-300">
                {playCount}회
              </span>
            )}
            {!item.isReady && (
              <span className="rounded-md bg-amber-400/15 px-2 py-0.5 font-semibold text-amber-300">
                곧 오픈
              </span>
            )}
            {showNumber && (
              <span className="font-mono text-slate-500">#{item.id}</span>
            )}
          </div>
        </div>

        {/* 제목과 설명 */}
        <div className="space-y-1.5">
          <h3 className="text-base font-bold text-white transition-colors group-hover:text-[var(--c)]">
            {item.title}
          </h3>
          <p className="line-clamp-2 text-xs leading-relaxed text-slate-300">
            {item.description}
          </p>
        </div>

        {/* 핵심 메타: 소요시간 + 난이도 게이지 + 결과물 */}
        <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1 rounded-md bg-slate-950/90 px-2 py-0.5 font-mono text-slate-300">
            <svg viewBox="0 0 24 24" className="h-3 w-3 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" strokeLinecap="round" />
            </svg>
            {item.duration}
          </span>

          <span
            className="inline-flex items-center gap-1 rounded-md bg-slate-950/90 px-2 py-0.5 text-slate-300"
            title={`난이도 ${item.difficulty}`}
          >
            <span className="text-slate-400">난이도</span>
            <span className="flex items-end gap-0.5" aria-hidden="true">
              {[1, 2, 3].map((n) => (
                <span
                  key={n}
                  className={`w-1 rounded-full ${
                    n === 1 ? 'h-1.5' : n === 2 ? 'h-2' : 'h-2.5'
                  } ${n <= level ? 'bg-[var(--c)]' : 'bg-slate-700'}`}
                />
              ))}
            </span>
          </span>

          <span className="truncate text-slate-400">
            {item.outputs.slice(0, 2).join(' · ')}
          </span>
        </div>
      </div>

      {/* 하단 액션 */}
      <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-3.5">
        {onToggleFavorite ? (
          <button
            type="button"
            aria-pressed={Boolean(isFavorite)}
            onClick={() => onToggleFavorite(item.slug)}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              isFavorite
                ? 'border-amber-400/40 bg-amber-400/12 text-amber-300'
                : 'border-white/[0.08] bg-slate-950/60 text-slate-400 hover:border-white/20 hover:text-slate-100'
            }`}
          >
            <svg
              viewBox="0 0 24 24"
              className="h-3.5 w-3.5"
              fill={isFavorite ? 'currentColor' : 'none'}
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="m12 3 2.7 5.5 6 .9-4.3 4.2 1 6-5.4-2.8-5.4 2.8 1-6L3.3 9.4l6-.9z" />
            </svg>
            <span>{isFavorite ? '저장됨' : '저장'}</span>
          </button>
        ) : (
          <span className="text-[11px] font-medium text-slate-400">
            {item.styles.slice(0, 2).join(' · ')}
          </span>
        )}

        <Link
          href={`/play/${item.slug}`}
          className={`inline-flex min-h-9 items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-bold transition ${
            item.isReady
              ? 'bg-white/[0.08] text-white group-hover:bg-[var(--c)] group-hover:text-slate-950'
              : 'border border-white/10 bg-slate-900 text-slate-400 hover:text-white'
          }`}
        >
          <span>{item.isReady ? '플레이' : '상세 보기'}</span>
          <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">
            →
          </span>
        </Link>
      </div>
    </article>
  );
}
