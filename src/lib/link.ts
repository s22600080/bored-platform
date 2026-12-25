import { getProgress, mergeState, normalizeState, setProgress, type UserProgressState } from '@/hooks/useUserProgress';
import { dumpGames, removeGame, writeGame } from '@/lib/gameStore';
import { mergeGames } from '@/lib/transfer';

/** public/link.js가 주는 것. 두뇌 탐험, 종이 수학과 같은 파일이다. */
interface Link {
  key(): string | null;
  touch(): void;
}
type Cells = Record<string, unknown>;
interface LinkWindow {
  Link?: (o: { app: string; get: () => Cells; put: (changed: Cells) => void; merge: (key: string, mine: unknown, theirs: unknown) => unknown }) => Link;
  linkPanel?: (box: HTMLElement, link: Link, o: { site: string; what: string; button: string }) => void;
}
const EMPTY = normalizeState({});
const GAME = /^[a-z0-9:-]{1,60}$/;

/** 기록을 칸으로 나눈다. 소리·진동 설정과 방 꾸미기는 기기마다 다를 수 있어 잇지 않는다. */
export function toCells(s: UserProgressState, games: Cells): Cells {
  const out: Cells = { fav: s.favorites, cat: s.visitedCategories };
  for (const l of s.recentLogs) out[`l:${l.slug}`] = l;
  for (const [k, v] of Object.entries(s.stats)) out[`s:${k}`] = v;
  for (const [k, v] of Object.entries(s.missionDays)) out[`m:${k}`] = v;
  for (const [k, v] of Object.entries(games)) if (GAME.test(k)) out[`g:${k}`] = v;
  return out;
}

/** 칸을 다시 기록으로. 받은 값은 믿지 않고 normalizeState로 거른다. */
export function fromCells(cells: Cells, mine: UserProgressState): UserProgressState {
  const raw = { ...mine, favorites: cells.fav, visitedCategories: cells.cat, recentLogs: [] as unknown[], stats: {} as Cells, missionDays: {} as Cells };
  for (const [k, v] of Object.entries(cells)) {
    if (k.startsWith('l:')) raw.recentLogs.push(v);
    else if (k.startsWith('s:')) raw.stats[k.slice(2)] = v;
    else if (k.startsWith('m:')) raw.missionDays[k.slice(2)] = v;
  }
  const at = (v: unknown) => Date.parse(String((v as { playedAt?: string } | null)?.playedAt)) || 0;
  raw.recentLogs.sort((a, b) => at(b) - at(a));
  return normalizeState(raw);
}

/** 두 기기에서 다 바뀐 칸만 온다 */
export function mergeCell(key: string, a: unknown, b: unknown): unknown {
  if (key.startsWith('g:')) return mergeGames({ [key.slice(2)]: a }, { [key.slice(2)]: b })[key.slice(2)];
  const one = (v: unknown) => fromCells({ [key]: v }, EMPTY);
  return toCells(mergeState(one(a), one(b)), {})[key] ?? a;
}

let link: Link | null = null;
export function startLink(): Link | null {
  const w = window as unknown as LinkWindow;
  if (link || !w.Link) return link;
  link = w.Link({
    app: 'bored',
    get: () => toCells(getProgress(), dumpGames()),
    put: (changed) => {
      const cells = toCells(getProgress(), {});
      for (const [k, v] of Object.entries(changed)) {
        if (k.startsWith('g:')) {
          const id = k.slice(2);
          if (v === undefined) removeGame(id);
          else if (GAME.test(id)) writeGame(id, v);
        } else if (v === undefined) delete cells[k];
        else cells[k] = v;
      }
      setProgress(fromCells(cells, getProgress()));
      window.dispatchEvent(new Event('bored:daily'));
    },
    merge: mergeCell,
  });
  window.addEventListener('bored:saved', () => link?.touch());
  return link;
}

export function drawLink(box: HTMLElement) {
  const l = startLink();
  (window as unknown as LinkWindow).linkPanel?.(box, l as Link, { site: 'bored-platform.vercel.app', what: '기록이', button: 'link-btn' });
}
