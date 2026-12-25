'use client';

import { useMemo, useSyncExternalStore } from 'react';
import { CONTENTS } from '@/data/contents';
import { localDateKey } from '@/hooks/useUserProgress';
import { app } from '@/lib/app';
import { currentRun, dailyChallenge, dayKey, dayNumber, isDayKey, longestRun } from '@/lib/daily';
import { readGame, writeGame } from '@/lib/gameStore';

const EVENT = 'bored:daily';
interface Saved {
  days: string[];
  best: number;
}
const EMPTY: Saved = { days: [], best: 0 };
const read = (): Saved => {
  const s = readGame<Saved>('streak', EMPTY);
  return { days: [...new Set(s.days.filter(isDayKey))].sort(), best: s.best };
};

function subscribe(fn: () => void) {
  const names = [EVENT, 'storage', 'focus'];
  names.forEach((n) => window.addEventListener(n, fn));
  document.addEventListener('visibilitychange', fn);
  // 자정을 넘겨도 열어 둔 화면이 어제에 머물지 않게
  const id = window.setInterval(fn, 30_000);
  return () => {
    names.forEach((n) => window.removeEventListener(n, fn));
    document.removeEventListener('visibilitychange', fn);
    window.clearInterval(id);
  };
}
const snap = () => `${localDateKey()}|${JSON.stringify(read())}`;

export function useDaily() {
  const raw = useSyncExternalStore(subscribe, snap, () => '');
  return useMemo(() => {
    if (!raw) return null;
    const today = raw.slice(0, 10);
    const { days, best } = JSON.parse(raw.slice(11)) as Saved;
    return {
      today,
      days,
      done: days.includes(today),
      run: currentRun(days, today),
      best: Math.max(best, longestRun(days)),
      challenge: dailyChallenge(CONTENTS, today),
    };
  }, [raw]);
}

/** 오늘 도장을 찍는다. 이미 찍었으면 아무 일도 없다. */
export function stampToday() {
  const today = localDateKey();
  const s = read();
  if (s.days.includes(today)) return;
  const days = [...s.days, today].sort().slice(-400);
  writeGame('streak', { days, best: Math.max(s.best, longestRun(days)) });
  window.dispatchEvent(new Event(EVENT));
}

/** 앱의 위젯과 알림에 도장과 앞으로의 도전 제목을 알려 준다. */
export function syncApp() {
  const bridge = app();
  if (!bridge) return;
  const now = dayNumber(localDateKey());
  const next: Record<string, { slug: string; title: string }> = {};
  for (let i = 0; i < 40; i += 1) {
    const c = dailyChallenge(CONTENTS, dayKey(now + i));
    next[dayKey(now + i)] = { slug: c.slug, title: c.title };
  }
  bridge.sync(JSON.stringify({ days: read().days, next }));
}
