'use client';

import React, { useState } from 'react';
import { fx } from '@/lib/feedback';
import { logResult } from '@/lib/gameStore';
import { localDateKey } from '@/hooks/useUserProgress';
import { daysLived, formatCount, parseBirthDate } from '@/lib/uselessStats';
import { Bar, Box, Btn, Row, Say, Shell, Stage, circle, download, field, pick, rnd, seeded, shuffle, useLater, useSaved } from './kit';

/* ----------------------------- 생성기 공통 ----------------------------- */
function Generator({ slug, title, hint, make, action }: { slug: string; title: string; hint: string; make: () => string; action: string }) {
  const [now, setNow] = useState(make);
  const [kept, setKept] = useSaved<string[]>(`kept:${slug}`, []);
  return (
    <Shell title={title} hint={hint} stats={[kept.length > 0 && `모은 것 ${kept.length}개`]}>
      <p key={now} role="status" className="animate-card-in flex min-h-32 items-center justify-center rounded-xl bg-slate-950/70 p-5 text-center text-xl font-bold whitespace-pre-line">{now}</p>
      <Row>
        <Btn kind="main" className="flex-1" onClick={() => { setNow(make()); fx.flip(); }}>{action}</Btn>
        <Btn disabled={kept.includes(now)} onClick={() => { setKept((k) => [now, ...k].slice(0, 100)); logResult({ slug, title, kind: 'make', text: now.split('\n')[0] }); }}>{kept.includes(now) ? '담았어요' : '모아 두기'}</Btn>
      </Row>
      {kept.length > 0 && (
        <ul className="space-y-1.5 text-sm">
          {kept.map((k) => (
            <li key={k} className="flex items-center justify-between gap-2 rounded-lg bg-slate-950/70 px-3 py-1">
              <span className="whitespace-pre-line">{k}</span>
              <button type="button" className="min-h-11 shrink-0 px-2 text-slate-300 underline" onClick={() => setKept((l) => l.filter((x) => x !== k))}>빼기</button>
            </li>
          ))}
        </ul>
      )}
    </Shell>
  );
}
const NICK = ['잠자는,춤추는,배부른,수줍은,우주로 간,네모난,반짝이는,졸린,용감한,3분 늦은,말랑한,투명한,심심한,전설의'.split(','), '두부,감자,수달,선풍기,낙지,주전자,붕어빵,탐정,해파리,소파,고구마,펭귄,토마토,연필'.split(',')];
export const Nickname = () => <Generator slug="nickname-generator" title="랜덤 닉네임" hint="마음에 들면 모아 두세요." action="하나 더" make={() => `${pick(NICK[0])} ${pick(NICK[1])}${Math.random() < 0.3 ? ` ${rnd(99) + 1}호` : ''}`} />;
const NEWS = ['[속보],[단독],[포착],[충격 아님]'.split(','), '전국 고양이 협회,익명의 붕어빵,동네 비둘기 대표,은퇴한 공룡,어느 양말 한 짝,심심한 외계인'.split(','), '월요일을 없애자고 제안,"낮잠은 하루 세 번이 기본" 선언,잃어버린 우산 412개를 돌려줘,세계 멍 때리기 기록 경신,달에 편의점 개업,라면 국물의 비밀을 끝내 침묵'.split(','), '시민들 "그럴 줄 알았다",전문가 "나도 모르겠다",목격자 "일단 웃겼다",관계자 "내일 다시 오라"'.split(',')];
export const Headline = () => <Generator slug="fake-headline-generator" title="가짜 뉴스 헤드라인" hint="전부 지어낸 말이에요. 진짜 뉴스처럼 퍼뜨리지는 마세요!" action="다음 속보" make={() => `${pick(NEWS[0])} ${pick(NEWS[1])}, ${pick(NEWS[2])}\n${pick(NEWS[3])}`} />;

export function PoemBot() {
  const [word, setWord] = useState('');
  const [kind, setKind] = useState<'시' | '가사'>('시');
  const [out, setOut] = useState('');
  const [kept, setKept] = useSaved<string[]>('kept:poems', []);
  const make = (e: React.FormEvent) => {
    e.preventDefault();
    const w = word.trim().slice(0, 12) || '심심함';
    const a = shuffle([`${w}, 하고 불러 보면\n입안이 조금 환해진다`, `아무도 묻지 않은 오후에\n${w} 하나가 창가에 앉는다`, `나는 ${w} 쪽으로 걸었고\n그림자는 반대쪽으로 길었다`, `서랍 맨 안쪽에\n접어 둔 ${w}의 냄새`, `비가 그치자\n${w}만 남아 반짝였다`]);
    const b = shuffle([`밤새 켜 둔 불빛처럼 ${w}\n나를 비춰 줘`, `한 정거장만 더 가면\n${w}에 닿을까`, `오늘도 난 ${w}, 너는 저 멀리`, `괜찮아 천천히\n우리의 ${w}`]);
    setOut(kind === '시' ? `〈${w}〉\n\n${a.slice(0, 3).join('\n\n')}` : `[1절]\n${b[0]}\n${b[1]}\n\n[후렴]\n${w}, ${w}\n${b[2]}\n${w}, ${w}\n${b[3]}`);
    fx.gold();
  };
  return (
    <Shell title="시·가사 봇" hint="낱말을 하나 주면 준비된 문장 틀로 초안을 엮어 줘요. 인공지능이 아니라 규칙으로 쓰는 봇이에요.">
      <form className="space-y-2" onSubmit={make}>
        <input className={field} value={word} maxLength={12} onChange={(e) => setWord(e.target.value)} aria-label="낱말" placeholder="예: 우산" />
        <Row>{(['시', '가사'] as const).map((k) => <Btn key={k} kind={kind === k ? 'on' : 'sub'} aria-pressed={kind === k} onClick={() => setKind(k)}>{k}</Btn>)}<Btn kind="main" type="submit" className="flex-1">써 줘</Btn></Row>
      </form>
      {out && <><textarea className={`${field} min-h-64`} value={out} onChange={(e) => setOut(e.target.value)} aria-label="초안, 고칠 수 있어요" /><Btn onClick={() => { setKept((k) => [out, ...k].slice(0, 30)); logResult({ slug: 'ai-poem-lyrics', title: '시·가사 봇', kind: 'make', text: out.split('\n')[0] }); }}>고친 대로 보관하기</Btn></>}
      {kept.map((k, i) => <Box key={i} className="whitespace-pre-line">{k}</Box>)}
    </Shell>
  );
}

/* ----------------------------- 황당 상담소 ----------------------------- */
const DANGER = /죽고|죽을|자살|자해|사라지고 싶|살기 싫|살고 싶지|끝내고 싶|없어지고 싶/;
const COUNSEL: Record<string, string[]> = {
  '도사 봇': ['허허, "{w}"라… 그대의 고민은 산 아래 두고 온 만두와 같구나. 먼저 만두를 드시게.', '점괘를 보니 양말을 뒤집어 신으면 풀릴 운이로다. 근거는 없네.', '"{w}"는 구름이니, 구름에게는 구름의 사정이 있는 법.'],
  '로봇 봇': ['삐빅. "{w}" 분석 완료. 해결 확률 73%, 나머지 27%는 기분 탓입니다.', '권장 조치: 물 한 잔, 창문 열기, 그리고 이유 없는 춤 11초.', '오류: 고민이 너무 인간적입니다. 존중합니다.'],
  '할머니 봇': ['아이고, "{w}" 때문에 그랬어? 밥은 먹었고?', '그런 건 자고 일어나면 반은 작아져 있어. 나머지 반은 내가 혼내 줄게.', '내가 해 봐서 아는데, 그럴 땐 귤을 까먹는 거야.'],
};
export function AbsurdCounsel() {
  const [who, setWho] = useState('도사 봇');
  const [text, setText] = useState('');
  const [log, setLog] = useState<[string, string][]>([]);
  const [help, setHelp] = useState(false);
  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    setText('');
    if (DANGER.test(t)) return setHelp(true);
    setLog((l) => [[t, pick(COUNSEL[who]).replace('{w}', t.length > 18 ? `${t.slice(0, 18)}…` : t)] as [string, string], ...l].slice(0, 10));
    logResult({ slug: 'ai-absurd-counseling', title: '황당 봇 상담소', kind: 'play', text: `${who}에게 상담` });
  };
  return (
    <Shell title="황당 봇 상담소" hint="진지한 해결은 못 하지만 엉뚱하게는 답해요. 적은 고민은 저장하거나 보내지 않아요.">
      {help ? (
        <Box className="space-y-3 border-amber-400 text-base">
          <p>여기서는 장난으로 답하지 않을게요. 그 마음, 혼자 견디지 않았으면 해요.</p>
          <p>자살예방상담전화 <a className="font-bold underline" href="tel:109">109</a>는 24시간 받아요. 지금 위험하다면 <a className="font-bold underline" href="tel:119">119</a>에 전화하거나 가까운 사람에게 곁에 있어 달라고 해 주세요.</p>
          <Btn onClick={() => { setHelp(false); setLog([]); }}>상담소로 돌아가기</Btn>
        </Box>
      ) : (
        <>
          <Row>{Object.keys(COUNSEL).map((k) => <Btn key={k} kind={who === k ? 'on' : 'sub'} aria-pressed={who === k} onClick={() => setWho(k)}>{k}</Btn>)}</Row>
          <form className="flex gap-2" onSubmit={send}><input className={field} maxLength={100} value={text} onChange={(e) => setText(e.target.value)} aria-label="고민" placeholder="예: 월요일이 너무 자주 와요" /><Btn kind="main" type="submit">묻기</Btn></form>
          <div role="log" className="space-y-3">{log.map(([a, b], i) => <div key={`${log.length - i}`} className="space-y-1"><p className="ml-10 rounded-xl bg-slate-800 p-3 text-sm">{a}</p><p className="mr-10 rounded-xl bg-indigo-950 p-3 text-sm">{b}</p></div>)}</div>
        </>
      )}
    </Shell>
  );
}

/* ----------------------------- 오늘의 운세 ----------------------------- */
const LUCK = { 총운: ['느긋하게 움직일수록 잘 풀려요.', '작은 부탁을 들어주면 큰 웃음으로 돌아와요.', '미루던 일 하나를 끝내기 좋은 날.', '예상 못 한 연락이 반가워요.', '서두르면 제자리, 쉬어 가면 두 걸음.'], 만남: ['먼저 인사하면 분위기가 달라져요.', '오래된 친구가 떠오르는 날.', '말보다 듣기가 빛나요.', '웃긴 사진 한 장이 다리를 놓아요.'], 조심: ['우산을 두고 오기 쉬워요.', '단체방을 잘못 누를 수 있어요.', '새벽 야식은 내일의 나에게 미안해요.', '비밀번호를 세 번 틀릴 기운.'] };
export function Fortune() {
  const [name, setName] = useSaved('fortune-name', '');
  const [open, setOpen] = useState(false);
  const day = localDateKey();
  const r = seeded(`${day}:${name.trim()}`);
  const get = (l: string[]) => l[Math.floor(r() * l.length)];
  const lines = Object.entries(LUCK).map(([k, l]) => [k, get(l)]);
  const star = 1 + Math.floor(r() * 5);
  const item = get('빨간 양말,귤,동전 지갑,물병,연필,초록색 물건,따뜻한 음료'.split(','));
  const num = 1 + Math.floor(r() * 45);
  return (
    <Shell title="오늘의 운세" hint="같은 이름이면 하루 동안 같은 운세가 나와요. 재미로만 보세요." stats={[day]}>
      {open ? (
        <div className="animate-card-in space-y-3 rounded-2xl border-2 border-amber-400 bg-slate-950 p-5">
          <p className="text-center text-3xl text-amber-300" aria-label={`별 ${star}개`}>{'★'.repeat(star)}{'☆'.repeat(5 - star)}</p>
          {lines.map(([k, v]) => <p key={k}><b className="mr-2 text-sky-300">{k}</b>{v}</p>)}
          <p className="text-sm text-slate-300">행운의 물건 {item} · 행운의 숫자 {num}</p>
          <Btn onClick={() => setOpen(false)}>다른 이름으로 보기</Btn>
        </div>
      ) : (
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); setOpen(true); fx.gold(); logResult({ slug: 'daily-fortune', title: '오늘의 운세', kind: 'play', text: `별 ${star}개` }); }}>
          <input className={field} value={name} maxLength={12} onChange={(e) => setName(e.target.value)} aria-label="이름이나 별명" placeholder="이름이나 별명 (비워도 돼요)" /><Btn kind="main" type="submit">보기</Btn>
        </form>
      )}
    </Shell>
  );
}

/* ----------------------------- 노래·영화 추천 ----------------------------- */
const PICKS: Record<string, [string, string][]> = {
  신나고싶어: [['노래', 'Dynamite, BTS'], ['노래', 'Uptown Funk, 마크 론슨·브루노 마스'], ['영화', '극한직업 (2019)'], ['영화', '맘마 미아! (2008)'], ['노래', '붉은 노을, 이문세']],
  차분해지고싶어: [['노래', '밤편지, 아이유'], ['영화', '리틀 포레스트 (2018)'], ['영화', '패터슨 (2016)'], ['노래', '짐노페디 1번, 에릭 사티'], ['노래', '가을 우체국 앞에서, 윤도현']],
  울고싶어: [['영화', '코코 (2017)'], ['영화', '인사이드 아웃 (2015)'], ['노래', '보통의 존재, 언니네 이발관'], ['노래', '서른 즈음에, 김광석'], ['영화', '건축학개론 (2012)']],
  몰입하고싶어: [['영화', '기생충 (2019)'], ['영화', '인터스텔라 (2014)'], ['영화', '인셉션 (2010)'], ['노래', 'Bohemian Rhapsody, 퀸'], ['영화', '살인의 추억 (2003)']],
};
const MOODS: [string, string][] = [['신나고싶어', '신나고 싶어'], ['차분해지고싶어', '차분해지고 싶어'], ['울고싶어', '조금 울고 싶어'], ['몰입하고싶어', '푹 빠지고 싶어']];
export function DailyPick() {
  const [mood, setMood] = useState('');
  const [got, setGot] = useState<[string, string] | null>(null);
  const go = (m: string) => { setMood(m); const g = pick(PICKS[m].filter((x) => x !== got)); setGot(g); fx.flip(); logResult({ slug: 'daily-pick-song-movie', title: '노래·영화 추천', kind: 'play', text: g[1] }); };
  return (
    <Shell title="오늘의 노래·영화 추천" hint="지금 기분을 고르세요.">
      <div className="grid grid-cols-2 gap-2">{MOODS.map(([k, n]) => <Btn key={k} kind={mood === k ? 'on' : 'sub'} onClick={() => go(k)}>{n}</Btn>)}</div>
      {got && <Box className="animate-card-in text-center"><p className="text-slate-300">오늘의 {got[0]}</p><p className="mt-1 text-xl font-bold text-amber-300">{got[1]}</p><p className="mt-3"><a className="inline-flex min-h-11 items-center underline" target="_blank" rel="noreferrer" href={`https://www.youtube.com/results?search_query=${encodeURIComponent(got[1] + (got[0] === '영화' ? ' 예고편' : ''))}`}>유튜브에서 찾아보기 (새 창)</a></p></Box>}
      {mood && <Btn className="w-full" onClick={() => go(mood)}>다른 것</Btn>}
    </Shell>
  );
}

/* ----------------------------- 인생 통계 ----------------------------- */
export function LifeStats() {
  const [birth, setBirth] = useState('');
  const [days, setDays] = useState<number | null>(null);
  const [err, setErr] = useState('');
  const go = (e: React.FormEvent) => {
    e.preventDefault();
    const p = parseBirthDate(birth);
    const d = p.ok ? daysLived(p, new Date()) : null;
    setDays(d);
    setErr(p.ok ? (d === null ? '아직 오지 않은 날짜예요.' : '') : p.message);
  };
  const rows: [string, number, string][] = days === null ? [] : [['살아온 날', days, '일'], ['지나온 주말', Math.floor(days / 7), '번'], ['먹은 끼니 (하루 세 끼)', days * 3, '끼'], ['지구가 태양을 돈 거리', Math.round(days * 2.57), '백만 km'], ['본 보름달', Math.floor(days / 29.53), '번'], ['마신 물 (하루 1.5L)', Math.round(days * 1.5), 'L']];
  const next = days === null ? 0 : (Math.floor(days / 1000) + 1) * 1000;
  return (
    <Shell title="인생 통계 계산기" hint="생일로 어림잡은 숫자예요. 생일은 저장하지 않아요.">
      <form className="flex gap-2" onSubmit={go}><input type="date" className={field} value={birth} onChange={(e) => setBirth(e.target.value)} aria-label="생일" /><Btn kind="main" type="submit">계산</Btn></form>
      {err && <Say>{err}</Say>}
      {days !== null && <><ul className="grid gap-2 sm:grid-cols-2">{rows.map(([k, v, u]) => <li key={k} className="rounded-xl bg-slate-950/70 p-4"><p className="text-xs text-slate-300">{k}</p><p className="font-display text-xl text-amber-300">{formatCount(v)}{u}</p></li>)}</ul><Bar label={`다음 기념일 ${next.toLocaleString()}일까지 ${next - days}일`} value={days % 1000} max={1000} /></>}
    </Shell>
  );
}

/* ----------------------------- 랜덤 풍경 ----------------------------- */
const scene = (id: number) => {
  const r = seeded(`scene${id}`);
  return { id, hue: r() * 360, sun: [40 + r() * 280, 40 + r() * 70], kind: Math.floor(r() * 4), layers: [0, 1, 2, 3].map(() => [r() * 6, 8 + r() * 26, 0.008 + r() * 0.02]), dots: Array.from({ length: 60 }, () => [r() * 360, r() * 130, r()]) };
};
export function RandomScene() {
  const [s, setS] = useState(() => scene(rnd(999999)));
  const names = ['산 너머 해질 녘', '별이 뜬 능선', '안개 낀 바다', '눈 오는 언덕'];
  return (
    <Shell title="랜덤 풍경" hint="누를 때마다 코드가 새 풍경을 그려요. 같은 풍경은 거의 다시 나오지 않아요." stats={[names[s.kind], `풍경 번호 ${s.id}`]}>
      <Stage key={s.id} w={360} h={240} label={`코드로 그린 풍경: ${names[s.kind]}`} frame={(g) => {
        const night = s.kind === 1;
        const sky = g.createLinearGradient(0, 0, 0, 200);
        sky.addColorStop(0, `hsl(${s.hue} 50% ${night ? 9 : 45}%)`);
        sky.addColorStop(1, `hsl(${(s.hue + 45) % 360} 70% ${night ? 25 : 78}%)`);
        g.fillStyle = sky;
        g.fillRect(0, 0, 360, 240);
        circle(g, s.sun[0], s.sun[1], night ? 13 : 22, night ? '#f4efd8' : '#fff4c9');
        if (night || s.kind === 3) s.dots.forEach(([x, y, a]) => circle(g, x, s.kind === 3 ? y * 1.8 : y, 0.5 + a * (s.kind === 3 ? 2.2 : 1.1), `rgba(255,255,255,${0.35 + a * 0.6})`));
        s.layers.forEach(([p, amp, f], i) => {
          g.fillStyle = s.kind === 3 ? `hsl(${s.hue} 25% ${88 - i * 9}%)` : `hsl(${(s.hue + 20 * i) % 360} 38% ${(night ? 17 : 44) - i * (night ? 4 : 10)}%)`;
          g.beginPath();
          g.moveTo(0, 240);
          for (let x = 0; x <= 360; x += 4) g.lineTo(x, 125 + i * 28 - Math.sin(x * f + p) * amp * (s.kind === 2 ? 0.15 : 1) - Math.sin(x * f * 2.7 + p * 2) * amp * 0.3 * (s.kind === 2 ? 0.3 : 1));
          g.lineTo(360, 240);
          g.fill();
        });
      }} />
      <Row><Btn kind="main" className="flex-1" onClick={() => setS(scene(rnd(999999)))}>다음 풍경</Btn><Btn onClick={() => { const c = document.querySelector<HTMLCanvasElement>('canvas[data-stage]'); if (c) download(`풍경-${s.id}.png`, c.toDataURL('image/png')); }}>PNG 저장</Btn></Row>
    </Shell>
  );
}

/* ----------------------------- 나라·위키·여행지 ----------------------------- */
const LANDS: [string, string, string, string, string][] = [
  ['아이슬란드', '레이캬비크', '아이슬란드어', '화산과 빙하가 함께 있는 섬나라', '전기의 거의 전부를 수력과 지열로 만들어요.'],
  ['몽골', '울란바토르', '몽골어', '초원과 유목 문화', '이동식 집 게르에서 지내는 사람이 많아요.'],
  ['페루', '리마', '스페인어·케추아어 등', '잉카 유적 마추픽추', '감자의 고향으로 수천 가지 품종이 자라요.'],
  ['부탄', '팀푸', '종카어', '히말라야의 작은 왕국', '국민총행복이라는 지표로 유명해요.'],
  ['모로코', '라바트', '아랍어·아마지그어', '사하라 사막과 푸른 도시 셰프샤우엔', '민트차를 높은 곳에서 따라 줘요.'],
  ['뉴질랜드', '웰링턴', '영어·마오리어 등', '빙하, 화산, 피오르', '사람보다 양이 훨씬 많아요.'],
  ['핀란드', '헬싱키', '핀란드어·스웨덴어', '호수가 아주 많은 나라', '사우나 문화가 유네스코 무형유산이에요.'],
  ['마다가스카르', '안타나나리보', '말라가시어·프랑스어', '바오바브나무와 여우원숭이', '여우원숭이는 야생에서 이 나라 주변에만 살아요.'],
  ['에콰도르', '키토', '스페인어', '적도가 지나는 나라', '갈라파고스 제도가 이 나라 땅이에요.'],
  ['요르단', '암만', '아랍어', '바위를 깎아 만든 도시 페트라', '사해에서는 몸이 둥둥 떠요.'],
  ['포르투갈', '리스본', '포르투갈어', '푸른 타일 아줄레주', '세계 코르크의 절반쯤을 만들어요.'],
  ['케냐', '나이로비', '스와힐리어·영어', '마사이마라 초원', '해마다 누 떼가 대이동을 해요.'],
  ['베트남', '하노이', '베트남어', '섬 수천 개가 떠 있는 할롱베이', '세계에서 손꼽히는 커피 생산국이에요.'],
  ['스위스', '베른', '독일어·프랑스어·이탈리아어·로만슈어', '알프스 산맥', '공용어가 네 개예요.'],
  ['튀르키예', '앙카라', '튀르키예어', '열기구가 뜨는 카파도키아', '이스탄불은 두 대륙에 걸쳐 있어요.'],
  ['칠레', '산티아고', '스페인어', '남북으로 약 4300km나 긴 나라', '아타카마 사막은 세계에서 가장 건조한 곳 중 하나예요.'],
];
export function CountryTrip() {
  const [seen, setSeen] = useSaved<string[]>('countries', []);
  const [c, setC] = useState(() => pick(LANDS));
  const go = () => { const n = pick(LANDS.filter((x) => x !== c && (seen.length >= LANDS.length || !seen.includes(x[0])))) ?? pick(LANDS); setC(n); setSeen((s) => [...new Set([...s, c[0], n[0]])]); fx.zone(); };
  return (
    <Shell title="랜덤 국가 탐험" hint="비행기에서 눈을 감고 지도를 짚었더니…" stats={[`여권 도장 ${seen.length} / ${LANDS.length}`]}>
      <div key={c[0]} className="animate-card-in space-y-2 rounded-xl bg-slate-950/70 p-5 text-sm"><p className="font-display text-3xl text-amber-300">{c[0]}</p><p>수도 <b>{c[1]}</b> · 언어 <b>{c[2]}</b></p><p>{c[3]}</p><p className="text-emerald-300">{c[4]}</p></div>
      <Row><Btn kind="main" className="flex-1" onClick={go}>다음 나라로</Btn><a className="inline-flex min-h-11 items-center px-3 text-sm underline" target="_blank" rel="noreferrer" href={`https://ko.wikipedia.org/wiki/${encodeURIComponent(c[0])}`}>위키백과 (새 창)</a></Row>
    </Shell>
  );
}
const WIKI: Record<string, string> = {
  고래: '고래는 바다에 살지만 [포유류]라서 허파로 숨을 쉰다. 흰긴수염고래는 지금까지 알려진 동물 가운데 가장 크며, [공룡]보다 무겁다.',
  포유류: '젖을 먹여 새끼를 키우는 동물. [박쥐]처럼 날거나 [고래]처럼 헤엄치는 종류도 있다.',
  박쥐: '스스로 날 수 있는 유일한 [포유류]. 많은 종이 높은 [소리]를 내고 메아리로 길을 찾는다.',
  소리: '공기나 물의 떨림이 퍼져 나가는 것. 진공인 [우주]에서는 전해지지 않는다. [박쥐]와 [고래]는 소리로 길을 찾는다.',
  우주: '모든 [별]과 은하를 담은 공간. 나이는 약 138억 년으로 본다.',
  별: '핵융합으로 스스로 빛나는 천체. [태양]도 별이다. 별의 색은 [온도]를 알려 준다.',
  태양: '지구에서 가장 가까운 [별]. 빛이 지구까지 오는 데 약 8분 20초가 걸린다. [무지개]도 햇빛이 만든다.',
  무지개: '햇빛이 [물]방울 속에서 꺾이고 반사되어 색으로 나뉜 것. 늘 [태양]을 등지고 선 쪽에 보인다.',
  물: '얼면 부피가 커지는 드문 물질이다. 그래서 [얼음]이 물에 뜬다.',
  얼음: '[물]이 0도 아래에서 굳은 것. 남극의 얼음을 뚫어 옛날 [공기]를 연구한다.',
  공기: '약 78%가 질소, 21%가 산소다. 공기의 떨림이 [소리]가 된다.',
  온도: '물질을 이루는 알갱이가 얼마나 활발한지 나타낸다. 가장 낮은 온도는 섭씨 약 영하 273도다. [커피]가 식는 것도 온도 이야기다.',
  커피: '커피나무 열매의 씨앗을 볶아 우린 음료. [에티오피아]가 고향으로 알려져 있다.',
  에티오피아: '아프리카 동쪽의 나라. 자기만의 [달력]을 써서 한 해가 열세 달이다.',
  달력: '[태양]이나 달의 움직임으로 날짜를 세는 방법. 윤년은 하루를 더해 어긋남을 맞춘다.',
  공룡: '중생대에 번성한 파충류 무리. 오늘날의 [새]는 공룡의 후손이다.',
  새: '깃털이 있는 동물. [공룡]에서 갈라져 나왔다. 펭귄처럼 날지 못하는 새는 [얼음] 위에서도 산다.',
};
export function WikiTrip() {
  const keys = Object.keys(WIKI);
  const [path, setPath] = useState<string[]>(() => [pick(keys)]);
  const [goal, setGoal] = useState(() => pick(keys));
  const cur = path[path.length - 1];
  const win = cur === goal && path.length > 1;
  const newGoal = () => { const a = pick(keys); setPath([a]); setGoal(pick(keys.filter((k) => k !== a))); };
  return (
    <Shell title="랜덤 위키 탐험" hint="파란 낱말을 따라 목표 문서까지 가 보세요." stats={[`목표: ${goal}`, `${path.length - 1}번 이동`]}>
      <div key={cur} className="animate-card-in rounded-xl bg-slate-950/70 p-5"><p className="font-display text-2xl text-amber-300">{cur}</p><p className="mt-3 leading-loose">{WIKI[cur].split(/(\[[^\]]+\])/).map((p, i) => p[0] === '[' ? <button key={i} type="button" className="font-bold text-[#8fd8ff] underline" onClick={() => { const k = p.slice(1, -1); setPath([...path, k]); if (k === goal) { fx.success(); logResult({ slug: 'random-wiki-explorer', title: '랜덤 위키 탐험', kind: 'play', text: `${goal}까지 ${path.length}번` }); } else fx.flip(); }}>{p.slice(1, -1)}</button> : p)}</p></div>
      <Say>{win ? `도착! ${path.length - 1}번 만에 왔어요.` : ''}</Say>
      <p className="text-xs text-slate-300">지나온 길: {path.join(' → ')}</p>
      <Row><Btn kind="main" onClick={newGoal}>새 목표</Btn><a className="inline-flex min-h-11 items-center px-3 text-sm underline" target="_blank" rel="noreferrer" href="https://ko.wikipedia.org/wiki/특수:임의문서">진짜 위키백과 임의 문서 (새 창)</a></Row>
    </Shell>
  );
}
const TRIPS: [string, string, string[]][] = [
  ['경주', '도시 전체가 박물관', ['대릉원 산책', '첨성대', '동궁과 월지 야경']], ['전주', '한옥과 맛있는 골목', ['한옥마을', '경기전', '남부시장']], ['포항', '해 뜨는 바다', ['호미곶', '영일대 해변', '구룡포 골목']], ['제주 서쪽', '바람과 노을', ['협재 해변', '오름 하나 오르기', '노을 보며 저녁']],
  ['강릉', '커피와 바다', ['안목 커피거리', '경포호 한 바퀴', '중앙시장']], ['순천', '갈대와 정원', ['순천만습지', '국가정원', '낙안읍성']], ['통영', '항구와 섬', ['동피랑 벽화마을', '케이블카', '중앙시장']], ['단양', '강과 절벽', ['도담삼봉', '고수동굴', '만천하 스카이워크']], ['군산', '시간이 멈춘 거리', ['근대역사박물관', '초원사진관', '은파호수공원']], ['공주', '백제의 도시', ['공산성', '무령왕릉', '제민천 산책']],
];
export function TravelPick() {
  const [t, setT] = useState(() => pick(TRIPS));
  const [plan, setPlan] = useSaved<string[]>('trips', []);
  return (
    <Shell title="랜덤 여행지" hint="다음 주말, 여기 어때요? 운영 시간은 떠나기 전에 꼭 확인하세요." stats={[plan.length > 0 && `가고 싶은 곳 ${plan.length}`]}>
      <div key={t[0]} className="animate-card-in rounded-xl bg-slate-950/70 p-5"><p className="font-display text-3xl text-amber-300">{t[0]}</p><p className="mt-1 text-slate-300">{t[1]}</p><ol className="mt-3 list-decimal space-y-1 pl-5 text-sm">{t[2].map((x) => <li key={x}>{x}</li>)}</ol></div>
      <Row><Btn kind="main" className="flex-1" onClick={() => { setT(pick(TRIPS.filter((x) => x !== t))); fx.whoosh(); }}>다른 곳</Btn><Btn onClick={() => setPlan((p) => (p.includes(t[0]) ? p.filter((x) => x !== t[0]) : [...p, t[0]]))}>{plan.includes(t[0]) ? '담은 곳에서 빼기' : '가고 싶어요'}</Btn></Row>
      {plan.length > 0 && <Box>가고 싶은 곳: {plan.join(', ')}</Box>}
    </Shell>
  );
}

/* ----------------------------- 점심 룰렛·사다리 ----------------------------- */
export function LunchWheel() {
  const [list, setList] = useSaved<string[]>('lunch', ['김치찌개', '돈가스', '비빔밥', '떡볶이', '쌀국수', '햄버거']);
  const [text, setText] = useState('');
  const [turn, setTurn] = useState(0);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('돌리면 운명이 정해져요.');
  const later = useLater();
  const n = list.length;
  const go = () => {
    const k = rnd(n);
    setBusy(true);
    setTurn((t) => Math.ceil(t / 360) * 360 + 1440 - (k + 0.5) * (360 / n));
    fx.whoosh();
    later(() => { setBusy(false); setMsg(`오늘은 ${list[k]}!`); fx.success(); logResult({ slug: 'lunch-roulette', title: '뭐 먹지 룰렛', kind: 'play', text: list[k] }); }, 2600);
  };
  const pt = (a: number, r: number) => `${Math.sin(a) * r} ${-Math.cos(a) * r}`;
  return (
    <Shell title="뭐 먹지 룰렛" hint="메뉴 말고 무엇이든 넣어도 돼요. 2개부터 12개까지.">
      <div className="relative mx-auto w-64"><span className="absolute -top-2 left-1/2 z-10 -translate-x-1/2 text-2xl text-sky-400" aria-hidden="true">▼</span>
        <svg viewBox="-50 -50 100 100" role="img" aria-label={`룰렛: ${list.join(', ')}`} style={{ transform: `rotate(${turn}deg)`, transition: 'transform 2.5s cubic-bezier(.1,.7,.1,1)' }}>
          {list.map((x, i) => { const a = (i * 2 * Math.PI) / n; const b = ((i + 1) * 2 * Math.PI) / n; return <g key={x}><path d={`M0 0 L${pt(a, 49)} A49 49 0 ${b - a > Math.PI ? 1 : 0} 1 ${pt(b, 49)} Z`} fill={`hsl(${(i * 360) / n} 70% 68%)`} stroke="#0f0c24" /><text transform={`rotate(${((i + 0.5) * 360) / n}) translate(0 -30)`} textAnchor="middle" fontSize="5" fontWeight="700" fill="#0f0c24">{x.slice(0, 7)}</text></g>; })}
        </svg></div>
      <Say>{msg}</Say>
      <Btn kind="main" className="w-full" disabled={busy || n < 2} onClick={go}>돌리기</Btn>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); const t = text.trim().slice(0, 12); if (t && !list.includes(t) && n < 12) setList([...list, t]); setText(''); }}><input className={field} value={text} onChange={(e) => setText(e.target.value)} aria-label="추가할 것" placeholder="추가할 것" /><Btn type="submit" disabled={busy || n >= 12}>넣기</Btn></form>
      <Row>{list.map((x) => <Btn key={x} disabled={busy || n <= 2} aria-label={`${x} 빼기`} onClick={() => setList(list.filter((y) => y !== x))}>{x} ✕</Btn>)}</Row>
    </Shell>
  );
}
const rungs = (n: number) => Array.from({ length: 10 }, (_, y) => ({ y, x: rnd(n - 1) })).flatMap((r, i) => (n > 3 && i % 2 ? [r, { y: r.y, x: (r.x + 2) % (n - 1) }].filter((q, k, a) => !k || Math.abs(q.x - a[0].x) > 1) : [r]));
export function Ladder() {
  const [n, setN] = useState(4);
  const [names, setNames] = useState(['1번', '2번', '3번', '4번', '5번', '6번']);
  const [ends, setEnds] = useState(['꽝', '꽝', '당첨', '꽝', '커피', '꽝']);
  const [bars, setBars] = useState(() => rungs(4));
  const [who, setWho] = useState(-1);
  const X = (i: number) => 20 + (i * 260) / (n - 1);
  const Y = (y: number) => 20 + y * 16;
  const trace = (s: number) => { let x = s; const pts = [`${X(x)},0`]; for (let y = 0; y < 10; y += 1) { const b = bars.find((r) => r.y === y && (r.x === x || r.x + 1 === x)); if (b) { pts.push(`${X(x)},${Y(y)}`); x = b.x === x ? x + 1 : x - 1; pts.push(`${X(x)},${Y(y)}`); } } pts.push(`${X(x)},190`); return { end: x, pts: pts.join(' ') }; };
  const r = who >= 0 ? trace(who) : null;
  const inputs = (l: string[], set: (x: string[]) => void, label: string) => <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>{l.slice(0, n).map((v, i) => <input key={i} className="min-h-11 w-full rounded-lg border border-slate-600 bg-slate-950 px-1 text-center text-sm" aria-label={`${label} ${i + 1}`} maxLength={8} value={v} onChange={(e) => set(l.map((x, k) => (k === i ? e.target.value : x)))} />)}</div>;
  return (
    <Shell title="사다리 타기" hint="이름과 결과를 적고 출발할 사람을 고르세요.">
      <Row><span className="text-sm">사람 수</span>{[2, 3, 4, 5, 6].map((k) => <Btn key={k} kind={n === k ? 'on' : 'sub'} onClick={() => { setN(k); setBars(rungs(k)); setWho(-1); }}>{k}</Btn>)}</Row>
      {inputs(names, setNames, '이름')}
      <svg viewBox="0 0 300 190" className="w-full rounded-xl bg-slate-950" role="img" aria-label="사다리">
        {Array.from({ length: n }, (_, i) => <line key={i} x1={X(i)} x2={X(i)} y1="0" y2="190" stroke="#837ab3" strokeWidth="3" />)}
        {who >= 0 && bars.map((b, i) => <line key={i} x1={X(b.x)} x2={X(b.x + 1)} y1={Y(b.y)} y2={Y(b.y)} stroke="#837ab3" strokeWidth="3" />)}
        {r && <polyline points={r.pts} fill="none" stroke="#ffd23f" strokeWidth="5" />}
      </svg>
      {inputs(ends, setEnds, '결과')}
      <Say>{r ? `${names[who]} → ${ends[r.end]}` : '가로줄은 출발하면 보여요.'}</Say>
      <Row>{names.slice(0, n).map((x, i) => <Btn key={i} kind={who === i ? 'on' : 'main'} onClick={() => { setWho(i); fx.whoosh(); }}>{x} 출발</Btn>)}<Btn onClick={() => { setBars(rungs(n)); setWho(-1); }}>사다리 새로</Btn></Row>
    </Shell>
  );
}
