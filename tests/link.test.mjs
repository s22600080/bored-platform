import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';

test('link.js는 다른 앱과 같은 규칙으로 돌아간다', () => {
  const code = readFileSync(new URL('../public/link.js', import.meta.url), 'utf8');
  assert.match(code, /AES-GCM/);
  assert.match(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'), /connect-src[^;]*curriculum-routine-v3/);
});
