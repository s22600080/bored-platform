'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CATEGORIES, CONTENTS } from '@/data/contents';
import { ArcadeArt, GameArt } from '@/components/ArcadeArt';
import { CategoryIcon, shortCategory } from '@/components/CategoryIcon';
import { pickWeightedContent } from '@/components/EscapeButton';
import { useUserProgress } from '@/hooks/useUserProgress';
import { useDaily } from '@/hooks/useDaily';

const picks = [
  { label: '가볍게 한 판', slugs: ['reaction-test', 'whack-a-mole', 'bubble-wrap'] },
  { label: '머리 좀 써볼까', slugs: ['mini-sudoku', 'minesweeper-variant', 'infinite-scroll-quiz'] },
  { label: '느긋하게 쉬기', slugs: ['zone-out', 'daily-fortune', 'bubble-wrap'] },
  { label: '승부가 당겨', slugs: ['omok', 'connect-four', 'othello'] },
];

const tones = ['bg-[#d9efaa]', 'bg-[#ffcfb9]', 'bg-[#dfd0ff]'];
const playable = CONTENTS.filter((item) => item.isReady && item.cost === '무료');
const pill =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-ink px-4 text-sm font-bold transition-colors';

function Glyph({ name }: { name: 'play' | 'shuffle' | 'arrow' | 'bookmark' | 'clock' }) {
  const paths = {
    play: 'M8 5l12 7-12 7z',
    shuffle: 'M3 6h3c5 0 6 12 12 12h3m-4-4 4 4-4 4M3 18h3c5 0 6-12 12-12h3m-4-4 4 4-4 4',
    arrow: 'M5 12h14m-6-6 6 6-6 6',
    bookmark: 'M6 4h12v17l-6-4-6 4z',
    clock: 'M12 7v5l3 2M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z',
  };
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-[18px] shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} fill={name === 'play' ? 'currentColor' : undefined} />
    </svg>
  );
}

export default function HomePage() {
  const router = useRouter();
  const { favorites, toggleFavorite, recentLogs, visitedCategories } = useUserProgress();
  const daily = useDaily();
  const [mood, setMood] = useState(0);
  const featured = picks[mood].slugs.flatMap((slug) => playable.find((entry) => entry.slug === slug) ?? []);

  function randomPlay() {
    const item = pickWeightedContent(
      playable,
      recentLogs.map((log) => log.slug),
      visitedCategories,
    );
    if (item) router.push('/play/' + item.slug);
  }

  return (
    <main className="paper-page bg-paper text-ink">
      <div className="mx-auto max-w-[1200px] px-5 pt-7 sm:px-8 sm:pt-10 lg:px-10">
        <section
          aria-labelledby="hero-heading"
          className="grid overflow-hidden rounded-[18px] border-2 border-ink bg-[#ede8ff] shadow-[5px_5px_0_#211d25] md:grid-cols-[1.12fr_1fr]"
        >
          <div className="flex flex-col items-start justify-center px-6 py-8 sm:px-10 sm:py-11 lg:px-13">
            <span className="inline-flex items-center gap-2 rounded border border-ink bg-limepop px-2.5 py-1 font-mono text-xs font-bold tracking-[.12em]">
              <span aria-hidden="true">✦</span> FREE PLAY ARCADE
            </span>
            <h1
              id="hero-heading"
              className="mt-4 text-[clamp(2.65rem,5.3vw,5.3rem)] leading-[1.06] font-black tracking-[-.075em]"
            >
              심심할 틈
              <br />
              <span className="text-[#5935ad]">없을걸?</span>
            </h1>
            <p className="mt-4 max-w-[29ch] text-[15px] leading-[1.7] font-medium text-[#494154] sm:text-base">
              1분짜리 장난감부터 한 판 승부까지.
              <br />할 일 없는 순간을 가볍게 즐겨봐요.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                onClick={randomPlay}
                type="button"
                className={pill + ' cursor-pointer bg-limepop shadow-[3px_3px_0_#211d25] hover:bg-[#e6ff9f]'}
              >
                <Glyph name="shuffle" /> 랜덤 플레이
              </button>
              <Link href="/explore" className={pill + ' bg-paper hover:bg-white'}>
                전체 둘러보기 <Glyph name="arrow" />
              </Link>
            </div>
          </div>
          <div className="relative flex min-h-52 items-center justify-center overflow-hidden border-t-2 border-ink bg-[#875de0] px-3 md:border-t-0 md:border-l-2">
            <div
              className="absolute inset-0 bg-[radial-gradient(#f1e5ff_1px,transparent_1px)] bg-[size:22px_22px] opacity-45"
              aria-hidden="true"
            />
            <div className="relative w-full max-w-[480px]">
              <ArcadeArt />
            </div>
            <div className="absolute top-3 right-4 rounded bg-ink px-2 py-1 font-mono text-xs font-bold tracking-widest text-white">
              01 / INSERT FUN
            </div>
          </div>
        </section>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 rounded-md border border-ink bg-limepop px-4 py-2.5 text-center text-sm font-bold sm:gap-x-8">
          <span>{playable.length}개의 무료 놀거리</span>
          <span aria-hidden="true">✦</span>
          <span>가입 없이 바로 플레이</span>
          <span className="hidden sm:inline" aria-hidden="true">
            ✦
          </span>
          <span className="hidden sm:inline">기록은 이 기기에만 저장</span>
        </div>

        <section aria-labelledby="picks-heading" className="mt-10 sm:mt-12">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="font-mono text-xs font-bold tracking-[.16em] text-[#5935ad]">01 / QUICK PICKS</p>
              <h2 id="picks-heading" className="mt-1 text-3xl font-black tracking-tight sm:text-[2.55rem]">
                지금 뭐 하고 놀까?
              </h2>
            </div>
            <Link href="/explore" className="inline-flex min-h-11 items-center gap-2 text-sm font-bold hover:underline">
              모든 놀거리 <Glyph name="arrow" />
            </Link>
          </div>
          <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="기분별 추천">
            {picks.map((pick, i) => (
              <button
                key={pick.label}
                type="button"
                className={
                  pill +
                  (i === mood
                    ? ' cursor-pointer bg-ink text-paper'
                    : ' cursor-pointer bg-transparent hover:bg-[#ede8ff]')
                }
                aria-pressed={i === mood}
                onClick={() => setMood(i)}
              >
                {pick.label}
              </button>
            ))}
          </div>
          <ul className="mt-4 grid gap-4 sm:grid-cols-3">
            {featured.map((item, i) => {
              const saved = favorites.includes(item.slug);
              return (
                <li
                  key={item.slug}
                  className="group relative overflow-hidden rounded-xl border border-ink bg-[#fffdf6] shadow-[3px_3px_0_#211d25] transition-transform hover:-translate-y-0.5"
                >
                  <Link href={'/play/' + item.slug} className="block rounded-xl focus-visible:-outline-offset-4">
                    <div className={'relative h-32 border-b border-ink ' + tones[i]}>
                      <span className="absolute top-3 left-3 rounded border border-ink bg-paper px-2 py-0.5 font-mono text-xs font-bold">
                        0{i + 1}
                      </span>
                      <GameArt variant={i} />
                    </div>
                    <div className="p-4">
                      <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-[#514759]">
                        <Glyph name="clock" /> {item.duration} <span aria-hidden="true">·</span>{' '}
                        {shortCategory(item.category)}
                      </div>
                      <h3 className="mt-1.5 text-lg font-extrabold sm:text-xl">{item.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-[#514759]">{item.description}</p>
                      <span className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-[#5935ad]">
                        <Glyph name="play" /> 플레이
                      </span>
                    </div>
                  </Link>
                  <button
                    type="button"
                    aria-label={item.title + (saved ? ' 저장 해제' : ' 저장')}
                    aria-pressed={saved}
                    onClick={() => toggleFavorite(item.slug)}
                    className={
                      'absolute top-2 right-2 grid size-11 cursor-pointer place-items-center rounded-md border border-ink hover:bg-limepop ' +
                      (saved ? 'bg-limepop' : 'bg-paper')
                    }
                  >
                    <Glyph name="bookmark" />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <section
          aria-labelledby="daily-heading"
          className="mt-12 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-ink bg-[#ede8ff] p-5 sm:p-7"
        >
          <div>
            <p className="font-mono text-xs font-bold tracking-[.16em] text-[#5935ad]">02 / DAILY QUEST</p>
            <h2 id="daily-heading" className="mt-1 text-2xl font-black">
              오늘의 도전
            </h2>
            <p className="mt-2 text-sm text-[#494154]">
              {daily
                ? daily.challenge.title + (daily.done ? ' · 오늘 도장 완료!' : ' · ' + daily.challenge.duration)
                : '매일 다른 놀거리에 도전해 보세요.'}
            </p>
          </div>
          <Link
            href={daily ? '/play/' + daily.challenge.slug : '/mission'}
            className={pill + ' bg-limepop hover:bg-white'}
          >
            {daily?.done ? '한 번 더 하기' : '도전하기'} <Glyph name="arrow" />
          </Link>
        </section>

        <section aria-labelledby="categories-heading" className="mt-12">
          <p className="font-mono text-xs font-bold tracking-[.16em] text-[#5935ad]">03 / EXPLORE</p>
          <h2 id="categories-heading" className="mt-1 text-2xl font-black sm:text-3xl">
            취향대로 골라보기
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {CATEGORIES.map((cat) => (
              <Link
                key={cat}
                href={'/explore?cat=' + encodeURIComponent(cat)}
                className={pill + ' justify-start bg-[#fffdf6] hover:bg-[#ede8ff]'}
              >
                <CategoryIcon category={cat} className="size-5 shrink-0" /> {shortCategory(cat)}
              </Link>
            ))}
          </div>
        </section>

        <footer className="mt-12 flex flex-wrap items-center justify-between gap-x-4 border-t border-ink py-4 text-sm font-semibold">
          <span>BORED? · 잠깐 놀다 가는 곳</span>
          <Link className="inline-flex min-h-11 items-center hover:underline" href="/privacy">
            개인정보 안내
          </Link>
        </footer>
      </div>
    </main>
  );
}
