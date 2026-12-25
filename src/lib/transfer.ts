/**
 * 웹과 앱 사이에 기록을 옮기는 링크. 기록은 주소의 # 뒤에만 들어가서 서버로 전송되지 않는다.
 * 합치기 규칙은 "아무것도 잃지 않기": 양쪽에 있으면 더 좋은 쪽이나 합친 쪽을 남긴다.
 */
export const SITE = 'https://bored-platform.vercel.app';
/** 메신저와 안드로이드가 무리 없이 넘기는 길이. 넘으면 백업 파일을 쓰게 한다. */
export const MAX_LINK = 100_000;
const MAX_TEXT = 2_000_000;

async function pipe(data: Uint8Array<ArrayBuffer>, by: CompressionStream | DecompressionStream, limit = Infinity) {
  const reader = new Blob([data]).stream().pipeThrough(by as unknown as ReadableWritablePair<Uint8Array, Uint8Array>).getReader();
  const parts: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > limit) {
      await reader.cancel();
      throw new Error('too big');
    }
    parts.push(value);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

export async function pack(text: string): Promise<string> {
  const z = await pipe(new TextEncoder().encode(text), new CompressionStream('deflate-raw'));
  let s = '';
  for (let i = 0; i < z.length; i += 8192) s += String.fromCharCode(...z.subarray(i, i + 8192));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function unpack(code: string): Promise<string> {
  const s = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
  const z = await pipe(Uint8Array.from(s, (c) => c.charCodeAt(0)), new DecompressionStream('deflate-raw'), MAX_TEXT);
  return new TextDecoder('utf-8', { fatal: true }).decode(z);
}

/** 붙여 넣은 글에서 기록 부분만 찾는다 (링크 전체여도, 코드만이어도 된다) */
export function findCode(text: string): string {
  const m = /[#&]d=([A-Za-z0-9_-]+)/.exec(text);
  if (m) return m[1];
  const t = text.trim();
  return /^[A-Za-z0-9_-]{20,}$/.test(t) ? t : '';
}

/** 작을수록 좋은 기록을 쓰는 게임 */
export const LOWER_IS_BETTER = new Set(['mouse-maze', 'minesweeper-variant', 'card-match', 'schulte-25', 'fifteen-puzzle', 'lights-out']);

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** 게임별 저장값 합치기. 규칙을 모르는 값은 이 기기의 것을 그대로 둔다. */
export function mergeGames(mine: Record<string, unknown>, theirs: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { ...mine };
  for (const [k, v] of Object.entries(theirs)) {
    const old = mine[k];
    if (old === undefined || old === null) {
      out[k] = v;
    } else if (k.startsWith('best:') && typeof old === 'number' && typeof v === 'number') {
      out[k] = LOWER_IS_BETTER.has(k.slice(5)) ? Math.min(old, v) : Math.max(old, v);
    } else if (k === 'streak' && isObj(old) && isObj(v)) {
      const days = [...(Array.isArray(old.days) ? old.days : []), ...(Array.isArray(v.days) ? v.days : [])];
      const best = [old.best, v.best].filter((n): n is number => typeof n === 'number');
      out[k] = { days: [...new Set(days)].sort().slice(-400), best: Math.max(0, ...best) };
    } else if (k === 'results' && Array.isArray(old) && Array.isArray(v)) {
      const seen = new Map([...v, ...old].filter(isObj).map((r) => [`${String(r.at)}${String(r.slug)}`, r]));
      out[k] = [...seen.values()].sort((a, b) => Number(b.at) - Number(a.at)).slice(0, 200);
    } else if (k === 'gacha' && isObj(old) && isObj(v) && isObj(old.got) && isObj(v.got)) {
      const got: Record<string, unknown> = { ...old.got };
      for (const [n, c] of Object.entries(v.got)) if (typeof c === 'number') got[n] = Math.max(c, Number(got[n]) || 0);
      out[k] = { ...old, got };
    } else if (Array.isArray(old) && Array.isArray(v) && [...old, ...v].every((x) => typeof x === 'string')) {
      out[k] = [...new Set([...old, ...v])];
    }
  }
  return out;
}
