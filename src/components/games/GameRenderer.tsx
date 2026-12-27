'use client';

import React, { useCallback, useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import UselessButton from './UselessButton';
import MysteryQuiz from './MysteryQuiz';
import DeepSea from './DeepSea';
import ReactionGame from './ReactionGame';
import RandomQuestion from './RandomQuestion';
import ZoneOut from './ZoneOut';
import UselessCalculator from './UselessCalculator';
import GameGuard from './GameGuard';
import { GAMES } from './registry';
import { useUserProgress } from '@/hooks/useUserProgress';

// 뽁뽁이는 판을 무작위로 만들기 때문에 서버에서 미리 그리면 브라우저와 어긋난다.
// 브라우저에서만 그리도록 한다.
const BubbleWrap = dynamic(() => import('./BubbleWrap'), {
  ssr: false,
  loading: () => (
    <div className="mx-auto max-w-2xl rounded-2xl border border-slate-800 bg-slate-950 p-8 text-center text-sm text-slate-300">
      뽁뽁이를 부풀리는 중...
    </div>
  ),
});

// 이어 하던 자리를 저장해 두므로 서버에서 그린 화면과 다를 수 있다
const BalanceGame = dynamic(() => import('./BalanceGame'), { ssr: false });

interface GameRendererProps {
  slug: string;
  title: string;
  category: string;
  isReady: boolean;
}

const PASSIVE = 10_000;
export default function GameRenderer(props: GameRendererProps) {
  const { slug, title, category, isReady } = props;
  const { recordPlay } = useUserProgress();
  // 같은 콘텐츠를 개발 모드의 이중 실행 등으로 두 번 기록하지 않도록 slug를 기억한다
  const recordedSlug = useRef<string | null>(null);

  // 열어 보기만 한 것은 세지 않는다. 한 번이라도 누르거나, 보는 콘텐츠에 10초 머물면 기록한다.
  const record = useCallback(() => {
    if (!isReady || recordedSlug.current === slug) return;
    recordedSlug.current = slug;
    recordPlay({ slug, title, category });
  }, [isReady, slug, title, category, recordPlay]);
  useEffect(() => {
    const id = window.setTimeout(record, PASSIVE);
    return () => window.clearTimeout(id);
  }, [record]);

  return (
    <div className="game-stage" onPointerDownCapture={record} onKeyDownCapture={record}>
      <Game {...props} />
    </div>
  );
}

function Game({ slug, title, isReady }: GameRendererProps) {

  if (!isReady) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-dashed border-slate-700 bg-slate-900/50 p-8 text-center text-slate-300">
        <p className="text-sm font-semibold text-amber-300">곧 오픈</p>
        <h2 className="mt-2 text-lg font-bold text-white">{title}</h2>
        <p className="mt-2 text-xs leading-relaxed text-slate-300">
          카탈로그에 등록된 항목으로, 단계별 확장 일정에 맞춰 순차적으로 열립니다.
          지금은 <strong>바로 가능</strong> 표시가 붙은 콘텐츠를 즐겨 보세요.
        </p>
      </div>
    );
  }

  switch (slug) {
    case 'bubble-wrap':
      return <BubbleWrap />;
    case 'useless-button-100':
      return <UselessButton />;
    case 'extreme-balance':
      return <BalanceGame />;
    case 'one-minute-mystery':
      return <MysteryQuiz />;
    case 'deep-sea-space-underground':
      return <DeepSea />;
    case 'reaction-test':
      return <ReactionGame />;
    case 'random-question':
      return <RandomQuestion />;
    case 'zone-out':
      return <ZoneOut />;
    case 'useless-calculator':
      return <UselessCalculator />;
    default: {
      const Found = GAMES[slug];
      if (Found) return <GameGuard key={slug}><Found /></GameGuard>;
      return (
        <div className="mx-auto max-w-2xl rounded-2xl border border-slate-800 bg-slate-900/50 p-6 text-center text-sm text-slate-300">
          연결된 플레이 모듈이 아직 없습니다. (slug: {slug})
        </div>
      );
    }
  }
}
