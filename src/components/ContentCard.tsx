import Link from 'next/link';
import type { ContentItem } from '@/data/contents';
import { categoryColor } from '@/lib/categoryColor';

interface ContentCardProps {
  item: ContentItem;
  isNewCategory?: boolean;
  playCount?: number;
}

/** 콘텐츠 한 칸: 카테고리 색, 소요시간·비용 뱃지, 곧 오픈 표시 */
export default function ContentCard({
  item,
  isNewCategory = false,
  playCount = 0,
}: ContentCardProps) {
  return (
    <article
      data-cat={categoryColor(item.category)}
      className={`flex flex-col justify-between rounded-2xl bg-slate-900 p-5 ${
        item.isReady ? 'pop' : 'border-2 border-dashed border-slate-700'
      }`}
    >
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span
            className={`rounded px-2 py-0.5 font-bold ${
              item.isReady ? 'bg-[var(--c)] text-slate-950' : 'bg-slate-800 text-slate-200'
            }`}
          >
            {item.category}
          </span>
          <span className="rounded bg-slate-950 px-2 py-0.5 font-mono text-slate-300">
            {item.duration}
          </span>
          <span className="rounded bg-slate-950 px-2 py-0.5 font-mono text-slate-300">
            {item.cost}
          </span>
          {!item.isReady && (
            <span className="rounded bg-slate-800 px-2 py-0.5 font-semibold text-amber-300">
              곧 오픈
            </span>
          )}
          {isNewCategory && (
            <span className="rounded bg-emerald-400 px-2 py-0.5 font-bold text-slate-950">
              새 카테고리
            </span>
          )}
          {playCount > 0 && (
            <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-slate-300">
              {playCount}회 플레이
            </span>
          )}
        </div>

        <h3 className="text-base font-bold text-white">{item.title}</h3>
        <p className="text-xs leading-relaxed text-slate-300">{item.description}</p>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 pt-2">
        <span className="text-[11px] text-slate-300">{item.outputs.join(' · ')}</span>
        <Link
          href={`/play/${item.slug}`}
          className={`rounded-xl px-4 py-2 text-xs font-bold ${
            item.isReady
              ? 'pop-btn bg-sky-400 text-slate-950 [--sh:#cc2a66]'
              : 'border-2 border-slate-700 bg-slate-900 text-slate-300 hover:text-white'
          }`}
        >
          {item.isReady ? '바로 시작' : '상세 보기'}
        </Link>
      </div>
    </article>
  );
}
