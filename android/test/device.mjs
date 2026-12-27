// 에뮬레이터에서 앱을 실제로 써 본다. CI(.github/workflows/android.yml)가 부른다.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { _android } from 'playwright-core';
import { CONTENTS } from '../../src/data/contents.ts';

const PKG = 'app.bored.play';
const out = process.argv[2];
mkdirSync(out, { recursive: true });
const sh = (...a) => execFileSync('adb', ['shell', ...a], { encoding: 'utf8', maxBuffer: 1 << 27 });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = (n) => writeFileSync(`${out}/${n}.png`, execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 1 << 27 }));
const focus = () => sh('dumpsys window | grep -E "mCurrentFocus|mFocusedApp"');
const until = async (what, fn, ms = 15000) => {
  const end = Date.now() + ms;
  for (;;) {
    const v = await fn();
    if (v) return v;
    if (Date.now() > end) throw new Error(`기다려도 안 됨: ${what}`);
    await wait(300);
  }
};
const tapText = (re) => {
  let m = null; // 가상 기기가 느리면 화면이 늦게 뜬다
  for (let k = 0; k < 6 && !m; k += 1) {
    if (k) sh('sleep 1.5');
    m = sh('rm -f /sdcard/u.xml; uiautomator dump /sdcard/u.xml >/dev/null 2>&1; cat /sdcard/u.xml 2>/dev/null; true').match(new RegExp(`${re}[^>]*bounds="\\[(\\d+),(\\d+)\\]\\[(\\d+),(\\d+)\\]"`, 'i'));
  }
  if (!m) throw new Error(`화면에 없음: ${re}`);
  sh(`input tap ${(+m[1] + +m[3]) / 2} ${(+m[2] + +m[4]) / 2}`);
};
const report = [];
let bad = 0;
const check = async (name, fn) => {
  if (/Application Not Responding: (?!app\.bored\.play)/.test(focus())) try { tapText('text="Wait"'); await wait(1500); } catch { /* 가상 기기의 다른 앱이 멈춘 창만 치운다 */ }
  try {
    const v = await fn();
    report.push(`통과  ${name}${v ? ` (${v})` : ''}`);
  } catch (e) {
    bad += 1;
    report.push(`실패  ${name}: ${String(e.message).split('\n').slice(0, 4).join(' / ')}`);
    try { shot(`fail-${bad}`); } catch { /* 화면을 못 찍어도 계속 */ }
  }
  console.log(report.at(-1));
  writeFileSync(`${out}/report.txt`, report.join('\n') + '\n');
};

process.on('uncaughtException', (e) => { console.log(e); writeFileSync(`${out}/report.txt`, `${report.join('\n')}\n중단: ${e.stack}\n`); process.exit(1); });
process.on('unhandledRejection', (e) => { throw e; });
const [device] = await _android.devices();
sh('settings put global window_animation_scale 0; settings put global transition_animation_scale 0; settings put global animator_duration_scale 0');
sh('settings put secure anr_show_background 0; settings put global hide_error_dialogs 1; am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS >/dev/null');
sh('cmd connectivity airplane-mode enable');
sh(`logcat -c; am force-stop ${PKG}; am start -W -n ${PKG}/.MainActivity`);
const attach = async () => (await device.webView({ pkg: PKG }, { timeout: 60000 })).page();
let page = await attach();
const errors = [];
const listen = () => page.on('pageerror', (e) => errors.push(`${page.url()}: ${e.message}`));
listen();
const SITE = 'https://bored-platform.vercel.app';
const go = (p) => page.goto(SITE + p, { waitUntil: 'load' });
const text = () => page.evaluate(() => document.body.innerText).catch(() => ''); // 화면이 넘어가는 중이면 빈 글자
const reopen = async () => {
  sh(`am force-stop ${PKG}; am start -W -n ${PKG}/.MainActivity`);
  await wait(1500);
  page = await attach();
  listen();
};

await check('비행기 모드에서 첫 화면', async () => {
  await until('오늘의 도전', async () => (await text()).includes('오늘의 도전'));
  await wait(1500);
  shot('01-home');
  return `WebView ${(await page.evaluate(() => navigator.userAgent)).match(/Chrome\/(\d+)/)[1]}`;
});
// DailyCard lives on the mission board; the redesigned home uses a compact quest.
await go('/mission/');
await page.locator('section[aria-label="오늘의 도전"] a[href*="/play/"]:not([href*="streak"])').waitFor();
const daily = await page.evaluate(() => document.querySelector('section[aria-label="오늘의 도전"] a[href*="/play/"]:not([href*="streak"])').getAttribute('href'));
await go('/');

await check('모든 화면이 안에 들어 있고 뒤로 가기가 된다', async () => {
  await page.click('nav[aria-label="하단 메뉴"] a[aria-label="탐색"]');
  await until('탐색', () => page.url().includes('/explore'));
  await wait(800);
  shot('02-explore');
  sh('input keyevent BACK');
  await until('홈으로', () => new URL(page.url()).pathname === '/');
  if (!focus().includes(PKG)) throw new Error('뒤로 가기에서 앱이 닫혔다');
});
await check('홈에서 뒤로 가면 앱을 나간다', async () => {
  await reopen();
  await until('홈', async () => (await text()).includes('오늘의 도전'));
  sh('input keyevent BACK');
  await until('나감', () => !focus().match(/mCurrentFocus.*app\.bored\.play/));
  await reopen();
});

await check('갑자기 꺼져도 방금 남긴 것이 그대로다', async () => {
  for (const [act, want] of [["localStorage.setItem('kill', '1')", '1'], ["localStorage.removeItem('kill')", null]]) {
    await page.evaluate(act);
    await reopen(); // 기다리지 않고 바로 강제로 끈다
    const got = await page.evaluate(() => localStorage.getItem('kill'));
    if (got !== want) throw new Error(`${act} → ${got}`);
  }
});
await check('알림을 켜면 권한을 묻고 예약된다', async () => {
  await go('/mission/');
  await page.locator('input[role="switch"]').waitFor();
  await page.locator('input[role="switch"]').click();
  await until('권한 창', () => focus().includes('permissioncontroller'));
  shot('03-ask');
  sh('uiautomator dump /sdcard/u.xml');
  const xml = sh('cat /sdcard/u.xml');
  const m = xml.match(/permission_allow_button"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/);
  sh(`input tap ${(+m[1] + +m[3]) / 2} ${(+m[2] + +m[4]) / 2}`);
  await until('켜짐', () => page.locator('input[role="switch"]').isChecked());
  await until('예약', () => sh('dumpsys alarm').includes('app.bored.play.RING'));
  await page.locator('input[role="switch"]').scrollIntoViewIfNeeded();
  await wait(500);
  shot('04-reminder');
});
await check('알림이 오늘의 도전을 알려 준다', async () => {
  sh(`am broadcast -a app.bored.play.RING -n ${PKG}/.Reminder`);
  const n = await until('알림', () => sh('dumpsys notification --noredact').match(/오늘의 도전: ([^\n)]+)/)?.[0]).catch((e) => { writeFileSync(`${out}/notification.txt`, sh('dumpsys notification --noredact; dumpsys activity broadcasts | grep -A12 bored')); throw e; });
  sh('cmd statusbar expand-notifications');
  await wait(1500);
  shot('05-notification');
  sh('cmd statusbar collapse');
  return n;
});
await check('버튼으로 홈 화면에 위젯을 놓는다', async () => {
  await go('/mission/');
  await page.locator('button:has-text("홈 화면에 위젯 놓기")').click();
  await wait(3000);
  shot('05b-widget-ask');
  sh('uiautomator dump /sdcard/u.xml');
  const m = sh('cat /sdcard/u.xml').match(/text="Add(?: automatically| to home screen)?"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/i);
  sh(`input tap ${(+m[1] + +m[3]) / 2} ${(+m[2] + +m[4]) / 2}`);
  await wait(2500);
  sh('input keyevent HOME');
  await wait(2500);
  shot('05c-widget');
  sh(`am start -n ${PKG}/.MainActivity`);
  await wait(1000);
});

await check('도전을 하면 도장이 찍히고 위젯 쪽에도 전해진다', async () => {
  await go(daily);
  await until('띠', async () => (await text()).includes('잠깐만 놀면'));
  shot('06-challenge');
  await until('도장', async () => (await text()).includes('1일 연속'), 40000);
  await wait(500);
  shot('07-stamped');
  const today = await page.evaluate(() => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-'); });
  await until('전달', () => { const x = sh(`run-as ${PKG} cat shared_prefs/bored.xml`); return new RegExp(`days&quot;:\\[&quot;${today}`).test(x); });
});
await check('이미 했으면 알림이 울리지 않는다', async () => {
  sh('cmd notification cancel_all 2>/dev/null; true');
  await reopen(); // 앱을 열면 떠 있던 알림이 지워진다
  await wait(1000);
  sh(`am broadcast -a app.bored.play.RING -n ${PKG}/.Reminder`);
  await wait(1500);
  if (/pkg=app\.bored\.play[^\n]*\n(?:(?!NotificationRecord).*\n)*.*오늘의 도전: /.test(sh('dumpsys notification --noredact').split('Archive')[0])) throw new Error('울렸다');
});
await check('앱을 완전히 껐다 켜도 기록이 남는다', async () => {
  await reopen();
  await go('/mission/');
  await until('기록', async () => /1\s*일 연속/.test(await text()));
  await wait(800);
  shot('08-home-after');
  sh('input keyevent HOME');
  await wait(1500);
  shot('08b-widget-done');
  sh(`am start -n ${PKG}/.MainActivity`);
  await wait(1000);
});

await check('보내기를 누르면 공유 화면이 뜬다', async () => {
  await go('/mission/');
  await page.locator('button:has-text("친구에게 보내기")').click();
  await until('공유', () => /chooser|resolver|intentresolver/i.test(focus()));
  shot('09-share');
  sh('input keyevent BACK');
  await until('돌아옴', () => focus().match(/mCurrentFocus.*app\.bored\.play/));
});
await check('백업 파일을 저장한다', async () => {
  await go('/history/');
  await page.locator('button:has-text("백업 내보내기")').click();
  await until('저장 화면', () => /documentsui/i.test(focus()));
  await wait(1500);
  shot('10-save');
  sh('uiautomator dump /sdcard/u.xml');
  const m = sh('cat /sdcard/u.xml').match(/text="(?:SAVE|Save|저장)"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/);
  sh(`input tap ${(+m[1] + +m[3]) / 2} ${(+m[2] + +m[4]) / 2}`);
  await until('파일', () => sh('ls /sdcard/Download /sdcard/Documents 2>/dev/null; true').includes('bored-backup'));
  await until('내용', () => { try { return JSON.parse(sh('cat /sdcard/Download/bored-backup* /sdcard/Documents/bored-backup* 2>/dev/null; true')).app === 'bored-platform'; } catch { return false; } });
});
await check('옮기기 링크를 누르면 앱에서 합쳐진다', async () => {
  const code = await page.evaluate(async () => {
    const o = { app: 'bored-platform', version: 1, data: { recentLogs: [], favorites: ['snake', 'omok'] }, games: { streak: { days: ['2020-01-01', '2020-01-02', '2020-01-03'], best: 3 }, 'best:snake': 77 } };
    const s = new Blob([JSON.stringify(o)]).stream().pipeThrough(new CompressionStream('deflate-raw'));
    return btoa(String.fromCharCode(...new Uint8Array(await new Response(s).arrayBuffer()))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  });
  sh(`am start -W -a android.intent.action.VIEW -d '${SITE}/move/#d=${code}' -p ${PKG}`);
  await until('찾음', async () => (await text()).includes('기록을 찾았어요'));
  shot('11-move');
  await page.locator('button:has-text("이 기기의 기록과 합치기")').click();
  await until('합침', async () => (await text()).includes('기록을 합쳤습니다'));
  const s = await page.evaluate(() => [localStorage.getItem('bored_game_v1:streak'), localStorage.getItem('bored_game_v1:best:snake'), localStorage.getItem('bored_platform_progress_v1')]);
  if (JSON.parse(s[0]).days.length !== 4 || s[1] !== '77' || !JSON.parse(s[2]).favorites.includes('omok') || !JSON.parse(s[2]).recentLogs.length) throw new Error(s.join(' '));
});
await check('앱과 웹을 열쇠로 잇는다', async () => {
  // 진짜 서버 대신 같은 규칙으로 답하는 것을 둔다
  let kept = null; const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*' };
  const say = (r, status, body) => r.fulfill({ status, headers: cors, contentType: 'application/json', body: JSON.stringify(body) });
  await page.route('**/api/v1/vault', (r) => { const m = r.request().method(), b = r.request().postData() ? JSON.parse(r.request().postData()) : null;
    if (m === 'OPTIONS') return say(r, 204, {}); if (m === 'POST') { kept = { blob: b.blob, rev: 1 }; return say(r, 201, { rev: 1 }); } if (!kept) return say(r, 404, {});
    if (m === 'GET') return say(r, 200, kept); if (m === 'PUT') { kept = { blob: b.blob, rev: kept.rev + 1 }; return say(r, 200, { rev: kept.rev }); } kept = null; return say(r, 200, { ok: true }); });
   await go('/move/'); await page.locator('.link button:has-text("열쇠 만들고 켜기")').click(); await until('열쇠', () => page.locator('.link textarea').count()); await page.locator('.link').scrollIntoViewIfNeeded(); await wait(500); shot('11b-link');
  await page.evaluate(() => { localStorage.setItem('bored_game_v1:best:snake', '99'); dispatchEvent(new Event('bored:saved')); }); await until('올림', () => kept.rev > 1); await page.locator('.link button:has-text("끄기")').click(); await page.locator('.link button:has-text("정말 끌까요?")').click(); await until('지움', () => kept === null); await page.unroute('**/api/v1/vault');
});
await check('초기화 확인 창이 뜨고 취소된다', async () => {
  await go('/history/');
  await until('준비', async () => !(await page.locator('button:has-text("기록 초기화")').isDisabled()));
  // 확인 창이 떠 있는 동안 화면은 멈춰 있으므로 기다리지 않는다
  await page.evaluate(() => { setTimeout(() => [...document.querySelectorAll('button')].find((b) => b.textContent.includes('기록 초기화')).click(), 50); });
  await wait(2000);
  shot('12-confirm');
  sh('input keyevent BACK');
  await wait(500);
  if (!(await page.evaluate(() => JSON.parse(localStorage.getItem('bored_platform_progress_v1')).recentLogs.length))) throw new Error('지워졌다');
});

await check(`콘텐츠 ${CONTENTS.length}개가 모두 열린다`, async () => {
  const wrong = [];
  for (const c of CONTENTS) {
    await go(`/play/${c.slug}/`);
    const ok = await page.waitForFunction(() => {
      const t = document.body.innerText;
      return !t.includes('불러오는 중') && !t.includes('부풀리는 중') && document.querySelector('main') && document.querySelector('main').children.length > 2;
    }, null, { timeout: 15000 }).then(() => true, () => false);
    await wait(150);
    const t = await text();
    if (!ok || !t.includes(c.title) || /아직 없습니다|문제가 생겼|오류가/.test(t)) wrong.push(c.slug);
  }
  if (wrong.length) throw new Error(wrong.join(', '));
});
for (const [slug, n] of [['number-shape-merge', '13'], ['bubble-wrap', '14'], ['brick-breaker', '15'], ['omok', '16']]) {
  await go(`/play/${slug}/`);
  await page.evaluate(() => document.querySelector('[data-daily], section.pop, main > :last-child')?.scrollIntoView({ block: 'start' }));
  await wait(1200);
  shot(`${n}-${slug}`);
}
await check('가로로 돌려도 화면이 유지된다', async () => {
  sh('settings put system accelerometer_rotation 0; settings put system user_rotation 1');
  await wait(2000);
  if (!page.url().includes('/play/omok')) throw new Error(page.url());
  if (await page.evaluate(() => innerWidth < innerHeight)) throw new Error('안 돌아갔다');
  shot('17-landscape');
  sh('settings put system user_rotation 0');
  await wait(1500);
});
await check('글자를 크게 해도 옆으로 넘치지 않는다', async () => {
  await go('/');
  const size = () => page.evaluate(() => document.querySelector('h1').getBoundingClientRect().height);
  const before = await size();
  sh('settings put system font_scale 1.5');
  await until('커짐', async () => (await size()) > before * 1.2);
  await wait(500);
  shot('18-big-text');
  try {
    for (const route of ['/', '/explore/', '/mission/', '/space/', '/history/', '/move/', '/privacy/', '/play/number-shape-merge/', '/play/bubble-wrap/', '/play/brick-breaker/', '/play/omok/']) {
      await go(route);
      await wait(500);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (over > 1) throw new Error(`${route}: ${over}px`);
    }
  } finally {
    sh('settings put system font_scale 1.0');
  }
});
await check('자바스크립트 오류가 없다', () => {
  if (errors.length) throw new Error(errors.slice(0, 5).join(' | '));
});
await check('앱이 멈추거나 꺼지지 않았다', () => {
  const log = sh('logcat -d -b crash,main,system');
  const m = log.match(/(FATAL EXCEPTION[^\n]*\n[^\n]*app\.bored\.play[^\n]*\n[^\n]*|ANR in app\.bored\.play[^\n]*)/);
  if (m) throw new Error(m[0]);
});

sh('cmd connectivity airplane-mode disable');
writeFileSync(`${out}/report.txt`, report.join('\n') + '\n');
await device.close();
process.exit(bad ? 1 : 0);
