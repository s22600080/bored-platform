/**
 * 오늘의 도전과 연속 기록. 날짜만으로 정해져서 서버 없이도 웹과 앱, 모든 사람에게 같은 도전이 나온다.
 * 화면과 상관없는 계산만 둔다. (tests/daily.test.mjs)
 */
export interface DailyItem {
  slug: string;
  title: string;
  category: string;
  duration: string;
  isReady: boolean;
}

/** 내 기록을 보는 화면이거나 하루 안에 끝나지 않아 도전으로 맞지 않는 것 */
const NOT_A_CHALLENGE = new Set([
  'my-activity-stats', 'my-choice-pattern', 'activity-result-log', 'personality-result-archive',
  'streak-missions', 'collection-complete', 'character-growth', 'weekly-mini-ranking',
  'live-activity-map', 'time-capsule-letter', 'creative-project', 'fake-loading-bar',
]);

const DAY = 86_400_000;
/** YYYY-MM-DD를 날짜 번호로. UTC 자정으로 계산해 서머타임에 흔들리지 않는다. */
export const dayNumber = (key: string) => Math.round(Date.parse(`${key}T00:00:00Z`) / DAY);
export const dayKey = (n: number) => new Date(n * DAY).toISOString().slice(0, 10);
export const isDayKey = (v: unknown): v is string =>
  typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));

function random(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 그날의 도전. 한 바퀴를 다 돌 때까지 같은 것이 다시 나오지 않는다. */
export function dailyChallenge<T extends DailyItem>(contents: readonly T[], day: string): T {
  const pool = contents
    .filter((c) => c.isReady && c.category !== '봇 대결·카드' && !NOT_A_CHALLENGE.has(c.slug) && ['1분 이하', '1~5분', '5~15분'].includes(c.duration))
    .sort((a, b) => (a.slug < b.slug ? -1 : 1));
  const n = dayNumber(day);
  const r = random(Math.floor(n / pool.length));
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(r() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool[n % pool.length];
}

/** 오늘까지 이어진 날 수. 오늘 아직 안 했으면 어제까지 센다. */
export function currentRun(days: readonly string[], today: string): number {
  const done = new Set(days.filter(isDayKey).map(dayNumber));
  let d = dayNumber(today);
  if (!done.has(d)) d -= 1;
  let n = 0;
  while (done.has(d)) {
    n += 1;
    d -= 1;
  }
  return n;
}

/** 지금까지 가장 길게 이어진 날 수 */
export function longestRun(days: readonly string[]): number {
  const list = [...new Set(days.filter(isDayKey).map(dayNumber))].sort((a, b) => a - b);
  let best = 0;
  let run = 0;
  list.forEach((d, i) => {
    run = i > 0 && d === list[i - 1] + 1 ? run + 1 : 1;
    best = Math.max(best, run);
  });
  return best;
}
