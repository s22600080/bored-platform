import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CONTENTS } from '../src/data/contents.ts';

const read = (f) => readFileSync(new URL(`../src/components/games/${f}`, import.meta.url), 'utf8');

test('목록의 모든 콘텐츠를 플레이할 수 있다', () => {
  const linked = new Set([...read('registry.tsx').matchAll(/^ {2}'([a-z0-9-]+)':/gm), ...read('GameRenderer.tsx').matchAll(/case '([a-z0-9-]+)'/g)].map((m) => m[1]));
  assert.deepEqual(CONTENTS.filter((c) => !c.isReady || !linked.has(c.slug)).map((c) => c.slug), []);
  assert.ok(CONTENTS.length >= 120);
});
test('slug와 번호가 겹치지 않는다', () => {
  assert.equal(new Set(CONTENTS.map((c) => c.slug)).size, CONTENTS.length);
  assert.equal(new Set(CONTENTS.map((c) => c.id)).size, CONTENTS.length);
});
