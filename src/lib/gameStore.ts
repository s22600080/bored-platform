/**
 * 게임별 저장소. 진행 상황(useUserProgress)과 따로 두되, 백업·초기화에는 함께 들어간다.
 * 읽은 값은 믿지 않고 처음 값과 모양이 같은 부분만 쓴다.
 */
const PREFIX = 'bored_game_v1:';

function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** 저장된 값을 처음 값의 모양에 맞춘다. 맞지 않는 칸은 처음 값으로 둔다. */
export function fit<T>(initial: T, raw: unknown): T {
  if (Array.isArray(initial)) return (Array.isArray(raw) ? raw : initial) as T;
  if (isObj(initial)) {
    if (!isObj(raw)) return initial;
    const keys = Object.keys(initial);
    if (keys.length === 0) return raw as T;
    const out: Record<string, unknown> = {};
    for (const k of keys) out[k] = fit((initial as Record<string, unknown>)[k], raw[k]);
    return out as T;
  }
  if (initial === null) return (raw === undefined ? null : raw) as T;
  if (typeof initial === 'number') return (typeof raw === 'number' && Number.isFinite(raw) ? raw : initial) as T;
  return (typeof raw === typeof initial ? raw : initial) as T;
}

export function readGame<T>(key: string, initial: T): T {
  if (typeof window === 'undefined') return initial;
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    return raw === null ? initial : fit(initial, JSON.parse(raw));
  } catch {
    return initial;
  }
}

export function writeGame(key: string, value: unknown): boolean {
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
    window.dispatchEvent(new Event('bored:saved'));
    return true;
  } catch {
    return false;
  }
}

export function removeGame(key: string) {
  try {
    window.localStorage.removeItem(PREFIX + key);
    window.dispatchEvent(new Event('bored:saved'));
  } catch {
    /* 저장소를 쓸 수 없으면 지울 것도 없다 */
  }
}

/** 백업용: 모든 게임 저장값 */
export function dumpGames(): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (!k?.startsWith(PREFIX)) continue;
      try {
        out[k.slice(PREFIX.length)] = JSON.parse(window.localStorage.getItem(k) ?? 'null');
      } catch {
        /* 깨진 값은 백업에 넣지 않는다 */
      }
    }
  } catch {
    /* 저장소 접근 불가 */
  }
  return out;
}

/** 모든 게임 저장값을 통째로 바꾼다 (초기화·되돌리기·백업 복원). 하나라도 못 쓰면 원래대로 돌려놓고 false */
export function replaceGames(next: Record<string, unknown>): boolean {
  const old = dumpGames();
  const put = (games: Record<string, unknown>) => {
    for (const k of Object.keys(dumpGames())) removeGame(k);
    return Object.entries(games).slice(0, 300).every(([k, v]) => !/^[a-z0-9:-]{1,60}$/.test(k) || writeGame(k, v));
  };
  if (put(next)) return true;
  put(old);
  return false;
}

export interface GameResult {
  slug: string;
  title: string;
  text: string;
  at: number;
  kind: 'play' | 'test' | 'make';
  score?: number;
}

/** 게임 결과를 한 줄로 남긴다. 결과 모음·통계·캐릭터 성장이 함께 쓴다. */
export function logResult(r: Omit<GameResult, 'at'>) {
  const list = readGame<GameResult[]>('results', []).filter(isResult);
  writeGame('results', [{ ...r, at: Date.now() }, ...list].slice(0, 200));
  window.dispatchEvent(new CustomEvent('bored:result', { detail: r.slug }));
}

export function isResult(r: unknown): r is GameResult {
  return isObj(r) && typeof r.slug === 'string' && typeof r.title === 'string' && typeof r.text === 'string' && typeof r.at === 'number';
}

export function readResults(): GameResult[] {
  return readGame<GameResult[]>('results', []).filter(isResult);
}
