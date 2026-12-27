import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (file) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');

test('모든 보조 페이지가 종이 테마와 기존 경로를 유지한다', () => {
  for (const page of ['mission', 'space', 'history', 'move', 'privacy', 'play/[slug]']) {
    const source = read(`src/app/${page}/page.tsx`);
    assert.match(source, /className="paper-page /, page);
    assert.doesNotMatch(source, /text-slate-|border-white|bg-slate-/, page);
  }
  const play = read('src/app/play/[slug]/page.tsx');
  assert.match(play, /dynamicParams = false/);
  assert.match(play, /generateStaticParams/);
  assert.match(play, /<DailyStrip slug=/);
});

test('게임 캐비닛은 기존 E2E 선택자와 입력 이벤트를 유지한다', () => {
  const kit = read('src/components/games/kit.tsx');
  assert.match(kit, /className="pop arcade-shell /);
  assert.match(kit, /arcade-playfield/);
  assert.match(kit, /data-stage/);
  assert.match(kit, /tabIndex=\{0\}/);
  assert.match(read('src/components/games/GameRenderer.tsx'), /onPointerDownCapture=\{record\} onKeyDownCapture=\{record\}/);
});

test('서비스 워커 v10은 기존 오프라인 페이지와 캐시 정리를 유지한다', () => {
  const sw = read('public/sw.js');
  assert.match(sw, /const VERSION = 'bored-v10'/);
  for (const route of ['/', '/explore/', '/mission/', '/space/', '/history/', '/move/', '/privacy/']) assert.ok(sw.includes(`'${route}'`), route);
  assert.match(sw, /keys\.filter\(\(k\) => k !== VERSION\)/);
  assert.match(sw, /req\.mode === 'navigate'/);
});

test('Android 시험은 실제 탐색 메뉴와 미션 도전 카드를 사용한다', () => {
  const nav = read('src/components/Navbar.tsx');
  assert.match(nav, /label: '탐색'/);
  const device = read('android/test/device.mjs');
  assert.ok(device.includes('nav[aria-label="하단 메뉴"] a[aria-label="탐색"]'));
  assert.ok(device.includes('section[aria-label="오늘의 도전"]'));
  assert.match(read('src/components/Daily.tsx'), /role="switch"/);
  for (const route of ['/mission/', '/space/', '/history/', '/move/', '/privacy/']) assert.ok(device.includes(`'${route}'`));
});
