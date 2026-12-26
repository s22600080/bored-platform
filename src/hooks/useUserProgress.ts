'use client';

import { useSyncExternalStore } from 'react';
import { dumpGames, replaceGames } from '@/lib/gameStore';
import { mergeGames } from '@/lib/transfer';

/* ------------------------------------------------------------------ */
/* 타입                                                                */
/* ------------------------------------------------------------------ */

export interface PlayLogEntry {
  slug: string;
  title: string;
  category: string;
  playedAt: string; // ISO 문자열
  count: number;
  bestScore?: number;
}

export interface UserProgressState {
  recentLogs: PlayLogEntry[];
  favorites: string[];
  visitedCategories: string[];
  /** 콘텐츠별 누적 수치 (예: bubbleTotal, bubbleGold) */
  stats: Record<string, number>;
  /** 날짜(YYYY-MM-DD, 로컬 시간) → 달성한 미션 id 목록 */
  missionDays: Record<string, string[]>;
  roomTheme: string;
  /** 소리·진동 켜기/끄기 */
  settings: { sound: boolean; haptics: boolean };
}

export interface ImportResult {
  ok: boolean;
  message: string;
}

interface Snapshot {
  state: UserProgressState;
  canUndo: boolean;
  warning: string | null;
}

/* ------------------------------------------------------------------ */
/* 상수·유틸                                                            */
/* ------------------------------------------------------------------ */

export const STORAGE_KEY = 'bored_platform_progress_v1';
const CORRUPT_BACKUP_KEY = 'bored_platform_progress_v1_corrupt';
const MAX_LOGS = 200; // 콘텐츠 수보다 넉넉하게: 넘치면 최고 기록이 사라진다
const MAX_LIST = 200;

export const EMPTY_STATE: UserProgressState = {
  recentLogs: [],
  favorites: [],
  visitedCategories: [],
  stats: {},
  missionDays: {},
  roomTheme: 'deep-sea',
  settings: { sound: true, haptics: true },
};

/** 로컬 시간 기준 YYYY-MM-DD (UTC가 아니라 사용자의 날짜 기준) */
export function localDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStr(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= 200;
}

function isNum(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

/**
 * 저장소나 가져온 파일의 내용을 믿지 않고, 형식이 맞는 값만 골라낸다.
 * 손상된 항목은 버리고 나머지는 살린다.
 */
export function normalizeState(raw: unknown): UserProgressState {
  if (!isRecord(raw)) return { ...EMPTY_STATE };

  const recentLogs: PlayLogEntry[] = [];
  if (Array.isArray(raw.recentLogs)) {
    for (const item of raw.recentLogs.slice(0, MAX_LOGS)) {
      if (
        isRecord(item) &&
        isStr(item.slug) &&
        isStr(item.title) &&
        isStr(item.category) &&
        isStr(item.playedAt) &&
        isNum(item.count) &&
        item.count >= 0 &&
        !Number.isNaN(new Date(item.playedAt).getTime())
      ) {
        recentLogs.push({
          slug: item.slug,
          title: item.title,
          category: item.category,
          playedAt: item.playedAt,
          count: Math.floor(item.count),
          bestScore: isNum(item.bestScore) ? item.bestScore : undefined,
        });
      }
    }
  }

  const strList = (value: unknown): string[] =>
    Array.isArray(value)
      ? Array.from(new Set(value.filter(isStr))).slice(0, MAX_LIST)
      : [];

  const stats: Record<string, number> = {};
  if (isRecord(raw.stats)) {
    for (const [key, value] of Object.entries(raw.stats).slice(0, MAX_LIST)) {
      if (isNum(value) && value >= 0) stats[key] = value;
    }
  }

  const missionDays: Record<string, string[]> = {};
  if (isRecord(raw.missionDays)) {
    for (const [day, ids] of Object.entries(raw.missionDays).slice(0, 400)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(day)) missionDays[day] = strList(ids);
    }
  }

  return {
    recentLogs,
    favorites: strList(raw.favorites),
    visitedCategories: strList(raw.visitedCategories),
    stats,
    missionDays,
    roomTheme: isStr(raw.roomTheme) ? raw.roomTheme : EMPTY_STATE.roomTheme,
    settings: {
      sound: !isRecord(raw.settings) || raw.settings.sound !== false,
      haptics: !isRecord(raw.settings) || raw.settings.haptics !== false,
    },
  };
}

/* ------------------------------------------------------------------ */
/* 모듈 단위 저장소 (모든 화면이 같은 데이터를 본다)                       */
/* ------------------------------------------------------------------ */

const SERVER_SNAPSHOT: Snapshot = {
  state: EMPTY_STATE,
  canUndo: false,
  warning: null,
};

let current: UserProgressState = EMPTY_STATE;
let warning: string | null = null;
let undoState: UserProgressState | null = null;
let undoGames: Record<string, unknown> = {};
let snapshot: Snapshot = SERVER_SNAPSHOT;
let loaded = false;
const listeners = new Set<() => void>();

function rebuildSnapshot() {
  snapshot = { state: current, canUndo: undoState !== null, warning };
}

function emit() {
  rebuildSnapshot();
  listeners.forEach((listener) => listener());
}

function readFromStorage() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      current = EMPTY_STATE;
      return;
    }
    current = normalizeState(JSON.parse(raw));
  } catch (error) {
    // JSON이 깨졌거나 저장소를 읽을 수 없는 경우
    current = EMPTY_STATE;
    if (error instanceof SyntaxError) {
      try {
        const broken = window.localStorage.getItem(STORAGE_KEY);
        if (broken) window.localStorage.setItem(CORRUPT_BACKUP_KEY, broken);
      } catch {
        /* 백업 실패는 무시 */
      }
      warning =
        '저장된 데이터가 손상되어 초기 상태로 시작했습니다. 손상된 원본은 브라우저에 따로 보관해 두었습니다.';
    } else {
      warning =
        '브라우저 저장소를 읽을 수 없습니다. 시크릿 모드이거나 저장이 차단된 상태일 수 있어요.';
    }
  }
}

function ensureLoaded() {
  if (loaded || typeof window === 'undefined') return;
  loaded = true;
  readFromStorage();
  rebuildSnapshot();
}

function persist(next: UserProgressState) {
  current = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event('bored:saved'));
    if (warning?.startsWith('저장 공간')) warning = null;
  } catch {
    warning =
      '저장 공간에 쓸 수 없어 이번 변경은 새로고침하면 사라질 수 있습니다. 백업 파일을 받아 두세요.';
  }
}

function commit(next: UserProgressState, keepUndo = false) {
  if (!keepUndo) undoState = null;
  persist(next);
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) {
      readFromStorage();
      emit();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

function getSnapshot(): Snapshot {
  ensureLoaded();
  return snapshot;
}

function getServerSnapshot(): Snapshot {
  return SERVER_SNAPSHOT;
}

const subscribeNoop = () => () => {};

/* ------------------------------------------------------------------ */
/* 동작 (모듈 함수라서 참조가 항상 같다)                                   */
/* ------------------------------------------------------------------ */

function recordPlay(payload: { slug: string; title: string; category: string }) {
  ensureLoaded();
  const existing = current.recentLogs.find((l) => l.slug === payload.slug);
  const entry: PlayLogEntry = {
    slug: payload.slug,
    title: payload.title,
    category: payload.category,
    playedAt: new Date().toISOString(),
    count: (existing?.count ?? 0) + 1,
    bestScore: existing?.bestScore,
  };
  const recentLogs = [
    entry,
    ...current.recentLogs.filter((l) => l.slug !== payload.slug),
  ].slice(0, MAX_LOGS);
  const visitedCategories = current.visitedCategories.includes(payload.category)
    ? current.visitedCategories
    : [...current.visitedCategories, payload.category];
  commit({ ...current, recentLogs, visitedCategories });
}

/** 낮을수록 좋은 기록(예: 반응속도 ms)을 최고 기록으로 저장 */
function recordScore(slug: string, score: number) {
  ensureLoaded();
  if (!Number.isFinite(score)) return;
  const target = current.recentLogs.find((l) => l.slug === slug);
  if (!target) return;
  if (typeof target.bestScore === 'number' && target.bestScore <= score) return;
  commit({
    ...current,
    recentLogs: current.recentLogs.map((l) =>
      l.slug === slug ? { ...l, bestScore: score } : l
    ),
  });
}

function addStat(key: string, amount = 1) {
  ensureLoaded();
  commit({
    ...current,
    stats: { ...current.stats, [key]: (current.stats[key] ?? 0) + amount },
  });
}

function toggleFavorite(slug: string) {
  ensureLoaded();
  const exists = current.favorites.includes(slug);
  commit({
    ...current,
    favorites: exists
      ? current.favorites.filter((s) => s !== slug)
      : [slug, ...current.favorites],
  });
}

/** 이미 저장된 미션과 합쳐서 저장 (하루 안에서는 줄어들지 않음) */
function saveMissionDay(day: string, ids: string[]) {
  ensureLoaded();
  const before = current.missionDays[day] ?? [];
  const merged = Array.from(new Set([...before, ...ids]));
  if (merged.length === before.length) return;
  commit({ ...current, missionDays: { ...current.missionDays, [day]: merged } });
}

function setRoomTheme(theme: string) {
  ensureLoaded();
  if (current.roomTheme === theme) return;
  commit({ ...current, roomTheme: theme });
}

function setSetting(key: 'sound' | 'haptics', value: boolean) {
  ensureLoaded();
  if (current.settings[key] === value) return;
  commit({ ...current, settings: { ...current.settings, [key]: value } }, true);
}

function clearProgress() {
  ensureLoaded();
  undoState = current;
  undoGames = dumpGames();
  replaceGames({});
  // 소리·진동 설정은 '기록'이 아니므로 초기화해도 유지한다
  commit({ ...EMPTY_STATE, settings: current.settings }, true);
}

function undoClear() {
  if (!undoState) return;
  const restored = undoState;
  undoState = null;
  replaceGames(undoGames);
  commit(restored);
}

function exportData(): string {
  ensureLoaded();
  return JSON.stringify(
    {
      app: 'bored-platform',
      version: 1,
      exportedAt: new Date().toISOString(),
      data: current,
      games: dumpGames(),
    },
    null,
    2
  );
}

/** 앱과 웹 잇기(lib/link.ts)가 쓴다 */
export function getProgress(): UserProgressState {
  ensureLoaded();
  return current;
}
export function setProgress(next: UserProgressState) {
  commit(next, true);
}

/** 두 기록을 합친다. 어느 쪽의 기록도 줄어들지 않는다. */
export function mergeState(a: UserProgressState, b: UserProgressState): UserProgressState {
  const logs = new Map(a.recentLogs.map((l) => [l.slug, l]));
  for (const l of b.recentLogs) {
    const old = logs.get(l.slug);
    if (!old) {
      logs.set(l.slug, l);
      continue;
    }
    const newer = Date.parse(l.playedAt) > Date.parse(old.playedAt) ? l : old;
    const best = [old.bestScore, l.bestScore].filter((n): n is number => typeof n === 'number');
    logs.set(l.slug, {
      ...newer,
      count: Math.max(old.count, l.count),
      bestScore: best.length ? Math.min(...best) : undefined,
    });
  }
  const union = (x: string[], y: string[]) => [...new Set([...x, ...y])].slice(0, MAX_LIST);
  const stats = { ...a.stats };
  for (const [k, v] of Object.entries(b.stats)) stats[k] = Math.max(stats[k] ?? 0, v);
  const missionDays = { ...a.missionDays };
  for (const [d, ids] of Object.entries(b.missionDays)) missionDays[d] = union(missionDays[d] ?? [], ids);
  return {
    recentLogs: [...logs.values()]
      .sort((x, y) => Date.parse(y.playedAt) - Date.parse(x.playedAt))
      .slice(0, MAX_LOGS),
    favorites: union(a.favorites, b.favorites),
    visitedCategories: union(a.visitedCategories, b.visitedCategories),
    stats,
    missionDays,
    roomTheme: a.roomTheme,
    settings: a.settings,
  };
}

function importData(text: string, mode: 'replace' | 'merge' = 'replace'): ImportResult {
  ensureLoaded();
  if (text.length > 2_000_000) {
    return { ok: false, message: '파일이 너무 큽니다. BORED? 백업 파일이 맞는지 확인해 주세요.' };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, message: 'JSON 형식이 아닙니다. BORED?에서 내보낸 백업 파일을 선택해 주세요.' };
  }
  if (!isRecord(parsed) || parsed.app !== 'bored-platform' || !isRecord(parsed.data)) {
    return { ok: false, message: 'BORED? 백업 파일이 아닙니다. 가져오기를 취소했습니다.' };
  }
  const incoming = normalizeState(parsed.data);
  const next = mode === 'merge' ? mergeState(current, incoming) : incoming;
  undoState = current;
  undoGames = dumpGames();
  // 예전 백업에는 games가 없다. 그때는 게임 저장값을 그대로 둔다.
  if (isRecord(parsed.games) && !replaceGames(mode === 'merge' ? mergeGames(undoGames, parsed.games) : parsed.games)) {
    undoState = null;
    return { ok: false, message: '저장 공간이 모자라 가져오지 못했습니다. 원래 기록은 그대로 있습니다.' };
  }
  commit(next, true);
  return {
    ok: true,
    message: `${mode === 'merge' ? '기록을 합쳤습니다' : '백업을 복원했습니다'}. 활동 기록 ${next.recentLogs.length}개, 즐겨찾기 ${next.favorites.length}개.`,
  };
}

/* ------------------------------------------------------------------ */
/* 훅                                                                  */
/* ------------------------------------------------------------------ */

export function useUserProgress() {
  const snap = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  // 서버/첫 렌더에서는 false, 브라우저에서 하이드레이션이 끝나면 true
  const hydrated = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  );
  const { state } = snap;

  return {
    hydrated,
    recentLogs: state.recentLogs,
    favorites: state.favorites,
    visitedCategories: state.visitedCategories,
    stats: state.stats,
    missionDays: state.missionDays,
    roomTheme: state.roomTheme,
    settings: state.settings,
    warning: snap.warning,
    canUndo: snap.canUndo,
    recordPlay,
    recordScore,
    addStat,
    toggleFavorite,
    saveMissionDay,
    setRoomTheme,
    setSetting,
    clearProgress,
    undoClear,
    exportData,
    importData,
  };
}
