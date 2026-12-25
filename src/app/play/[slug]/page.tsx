import Link from 'next/link';
import { notFound } from 'next/navigation';
import GameRenderer from '@/components/games/GameRenderer';
import { DailyStrip } from '@/components/Daily';
import FavoriteButton from '@/components/FavoriteButton';
import { CONTENTS } from '@/data/contents';
import { categoryColor } from '@/lib/categoryColor';

// 정적 export: 카탈로그의 모든 slug를 빌드 때 미리 만든다.
export const dynamicParams = false;

export function generateStaticParams() {
  return CONTENTS.map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const item = CONTENTS.find((c) => c.slug === slug);
  return { title: item ? `${item.title} · BORED?` : 'BORED?' };
}

export default async function PlayPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const item = CONTENTS.find((c) => c.slug === slug);

  if (!item) notFound();

  return (
    <main
      data-cat={categoryColor(item.category)}
      className="mx-auto max-w-4xl space-y-6 px-4 py-8 text-slate-100"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
        <Link href="/explore" className="hover:text-white">
          ← 콘텐츠 탐색으로 돌아가기
        </Link>
        <span>
          #{item.id} · {item.category}
        </span>
      </div>

      <header className="pop space-y-3 rounded-2xl bg-slate-900 p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h1 className="text-2xl font-bold text-white">{item.title}</h1>
          <FavoriteButton slug={item.slug} />
        </div>
        <p className="text-sm leading-relaxed text-slate-300">{item.description}</p>

        <dl className="grid grid-cols-2 gap-3 pt-2 text-xs sm:grid-cols-4">
          <div className="rounded-xl bg-slate-950/80 p-3">
            <dt className="text-slate-300">예상 시간</dt>
            <dd className="mt-1 font-semibold text-slate-100">{item.duration}</dd>
          </div>
          <div className="rounded-xl bg-slate-950/80 p-3">
            <dt className="text-slate-300">비용</dt>
            <dd className="mt-1 font-semibold text-slate-100">{item.cost}</dd>
          </div>
          <div className="rounded-xl bg-slate-950/80 p-3">
            <dt className="text-slate-300">결과물</dt>
            <dd className="mt-1 font-semibold text-slate-100">{item.outputs.join(', ')}</dd>
          </div>
          <div className="rounded-xl bg-slate-950/80 p-3">
            <dt className="text-slate-300">활동 성격</dt>
            <dd className="mt-1 font-semibold text-slate-100">{item.styles.join(', ')}</dd>
          </div>
        </dl>
      </header>

      <DailyStrip slug={item.slug} />
      <GameRenderer
        slug={item.slug}
        title={item.title}
        category={item.category}
        isReady={item.isReady}
      />
    </main>
  );
}
