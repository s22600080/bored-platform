import Link from 'next/link';
import { notFound } from 'next/navigation';
import GameRenderer from '@/components/games/GameRenderer';
import { DailyStrip } from '@/components/Daily';
import FavoriteButton from '@/components/FavoriteButton';
import NextRandomButton from '@/components/NextRandomButton';
import { CategoryIcon, shortCategory } from '@/components/CategoryIcon';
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
      className="paper-page mx-auto min-w-0 max-w-4xl space-y-5 px-5 py-5 text-ink sm:space-y-6 sm:px-8 sm:py-10"
    >
      {/* 상단 내비게이션 바 */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <Link
          href="/explore"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-2xl border-2 border-ink bg-paper px-3 py-1.5 font-semibold text-[#514759] transition hover:border-ink hover:text-ink"
        >
          <span aria-hidden="true">←</span>
          <span>콘텐츠 탐색</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <span className="cat-pill inline-flex items-center gap-1.5 rounded-2xl px-2.5 py-1 text-[11px] font-bold">
            <CategoryIcon category={item.category} className="h-3.5 w-3.5" />
            <span>{shortCategory(item.category)}</span>
          </span>
          <span className="font-mono text-xs text-[#514759]">#{item.id}</span>
        </div>
      </div>

      {/* 타이틀 & 메타 헤더 */}
      <header className="surface bg-[#ede8ff] rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-[1_1_16rem] space-y-2">
            <h1 className="text-3xl font-black text-ink sm:text-5xl">
              {item.title}
            </h1>
            <p className="hidden text-sm leading-relaxed text-[#514759] sm:block">
              {item.description}
            </p>
            <div className="hidden flex-wrap items-center gap-1.5 pt-1 text-[11px] sm:flex">
              <span className="rounded-2xl bg-paper px-2.5 py-1 font-mono text-[#514759]">
                {item.duration}
              </span>
              <span className="rounded-2xl bg-paper px-2.5 py-1 text-[#514759]">
                난이도 {item.difficulty}
              </span>
              {item.styles.map((st) => (
                <span
                  key={st}
                  className="rounded-2xl border-2 border-ink bg-paper px-2 py-1 text-[#514759]"
                >
                  {st}
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <FavoriteButton slug={item.slug} />
            <NextRandomButton currentSlug={item.slug} />
          </div>
        </div>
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
