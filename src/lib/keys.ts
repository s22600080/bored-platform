// WASD를 화살표처럼 쓴다. 글자(key)가 아니라 자리(code)로 봐서 한글 입력 상태에서도 된다.
const WASD: Record<string, string> = { KeyW: 'ArrowUp', KeyA: 'ArrowLeft', KeyS: 'ArrowDown', KeyD: 'ArrowRight' };

export const arrowKey = (e: { key: string; code: string; ctrlKey?: boolean; metaKey?: boolean; altKey?: boolean }) =>
  e.ctrlKey || e.metaKey || e.altKey ? e.key : (WASD[e.code] ?? e.key);
