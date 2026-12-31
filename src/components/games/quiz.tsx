'use client';

import React, { useState } from 'react';
import { fx, vibrate } from '@/lib/feedback';
import { logResult } from '@/lib/gameStore';
import { Bar, Box, Btn, Row, Say, Shell, field, pick, rnd, shuffle, useBest, useLater, useSaved } from './kit';

/* ============================= 객관식 퀴즈 엔진 ============================= */
interface Q {
  q: string;
  o: string[]; // 첫 번째가 정답
  why?: string;
}
function QuizGame({ slug, title, hint, bank, size = 10, endless = false }: { slug: string; title: string; hint: string; bank: Q[]; size?: number; endless?: boolean }) {
  // 최근에 푼 문제는 뒤로 보내서, 다시 풀어도 새 문제부터 나온다
  const [seen, setSeen] = useSaved<string[]>(`seen:${slug}`, []);
  const build = () => {
    const mixed = shuffle(bank);
    const order = [...mixed.filter((x) => !seen.includes(x.q)), ...mixed.filter((x) => seen.includes(x.q)).sort((a, b) => seen.indexOf(a.q) - seen.indexOf(b.q))];
    return (endless ? order : shuffle(order.slice(0, size))).map((x) => ({ ...x, mix: shuffle(x.o) }));
  };
  const [set, setSet] = useState(build);
  const [i, setI] = useState(0);
  // 끝없이 푸는 퀴즈는 나갔다 와도 맞힌 수와 목숨이 이어진다
  const [run, setRun] = useSaved(`run:${slug}`, { score: 0, life: 3 });
  const [now, setNow] = useState(() => (endless && run.life > 0 ? run : { score: 0, life: 3 }));
  const { score, life } = now;
  const keep = (n: { score: number; life: number }) => { setNow(n); if (endless) setRun(n); };
  const [mine, setMine] = useState<string | null>(null);
  const [best, submit] = useBest(slug);
  const done = (!endless && i >= set.length) || life <= 0;
  const cur = set[i % set.length];
  const choose = (x: string) => {
    if (mine) return;
    setMine(x);
    setSeen((p) => [...p.filter((q) => q !== cur.q), cur.q].slice(-Math.floor(bank.length * 0.8)));
    if (x === cur.o[0]) {
      keep({ score: score + 1, life });
      if (endless) submit(score + 1);
      fx.ding(300);
    } else {
      fx.fail();
      vibrate(60);
      if (endless) keep({ score, life: life - 1 });
    }
  };
  const next = () => {
    setMine(null);
    setI(i + 1);
    if ((!endless && i + 1 >= set.length) || life <= 0) {
      submit(score);
      logResult({ slug, title, kind: 'play', text: `${score}문제 맞힘`, score });
      if (score >= (endless ? 20 : set.length * 0.7)) fx.success();
    }
  };
  const ended = done && mine === null;
  return (
    <Shell title={title} hint={hint} stats={[`맞힌 문제 ${score}`, endless ? `목숨 ${'♥'.repeat(Math.max(0, life)) || '없음'}` : `${Math.min(i + 1, set.length)} / ${set.length}`, best !== null && `최고 ${best}`]}>
      {ended ? (
        <div className="space-y-4 text-center">
          <p className="font-display text-5xl text-amber-300">{score}문제</p>
          <Say>{score >= (endless ? 30 : set.length * 0.8) ? (endless ? '대단해요. 정말 많이 맞혔어요!' : '대단해요. 거의 다 맞혔어요!') : score >= (endless ? 12 : set.length * 0.5) ? (endless ? '꽤 많이 맞혔어요!' : '절반은 넘겼어요. 괜찮은데요?') : '틀린 만큼 새로 알게 됐어요.'}</Say>
          <Btn kind="main" onClick={() => { setSet(build()); setI(0); keep({ score: 0, life: 3 }); setMine(null); }}>다시 풀기</Btn>
        </div>
      ) : (
        <div className="space-y-4">
          <p key={i} className="animate-card-in min-h-20 rounded-xl bg-slate-950/70 p-5 text-center text-lg font-semibold whitespace-pre-line">{cur.q}</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {cur.mix.map((x) => (
              <Btn key={x} disabled={mine !== null && x !== mine && x !== cur.o[0]} onClick={() => choose(x)} className={mine ? (x === cur.o[0] ? '!border-emerald-400 !bg-emerald-950' : x === mine ? '!border-rose-400 !bg-rose-950' : '') : ''}>
                {x}
                {mine && x === cur.o[0] && ' (정답)'}
              </Btn>
            ))}
          </div>
          <Say>{mine && `${mine === cur.o[0] ? '맞았어요!' : `정답은 "${cur.o[0]}".`} ${cur.why ?? ''}`}</Say>
          {mine && <Btn kind="main" className="w-full" onClick={next}>다음</Btn>}
        </div>
      )}
    </Shell>
  );
}

const TF = (list: [string, boolean, string][]): Q[] => list.map(([q, ok, why]) => ({ q, o: ok ? ['진실', '거짓'] : ['거짓', '진실'], why }));
const LIES = TF([
  ['문어의 심장은 세 개다.', true, '아가미로 보내는 심장 둘, 온몸으로 보내는 심장 하나예요.'],
  ['금성의 하루는 금성의 1년보다 길다.', true, '자전에 약 243일, 공전에 약 225일이 걸려요.'],
  ['만리장성은 달에서 맨눈으로 보인다.', false, '너무 가늘어서 보이지 않아요.'],
  ['바나나는 식물학에서 베리(장과)로 분류된다.', true, '반대로 딸기는 장과가 아니에요.'],
  ['사람은 뇌를 10%만 쓴다.', false, '쉬고 있을 때도 뇌의 거의 모든 곳이 일해요.'],
  ['꿀벌은 춤으로 꽃의 위치를 알린다.', true, '8자 춤의 방향과 시간으로 방향과 거리를 전해요.'],
  ['번개는 같은 곳에 두 번 치지 않는다.', false, '높은 건물에는 한 해에도 여러 번 쳐요.'],
  ['펭귄은 북극에 산다.', false, '야생 펭귄은 거의 모두 남반구에 살아요.'],
  ['소리는 공기보다 물속에서 더 빠르다.', true, '물속에서 약 네 배 이상 빨라요.'],
  ['타조는 위험하면 머리를 모래에 묻는다.', false, '알을 살피거나 몸을 낮춘 모습을 오해한 거예요.'],
  ['다이아몬드는 탄소로 되어 있다.', true, '연필심의 흑연도 같은 탄소예요.'],
  ['금붕어의 기억력은 3초다.', false, '몇 달 동안 기억한다는 실험이 있어요.'],
  ['태양은 노란 불덩이로, 산소를 태워 빛난다.', false, '수소가 헬륨으로 바뀌는 핵융합으로 빛나요.'],
  ['코끼리는 점프하지 못한다.', true, '어른 코끼리는 네 발을 동시에 땅에서 떼지 못해요.'],
  ['한글날은 10월 9일이다.', true, '훈민정음 해례본의 기록을 바탕으로 정했어요.'],
]);
const TRAPS = TF([
  ['"나는 외동이고, 어제 내 여동생과 영화를 봤다."', false, '외동인데 여동생이 있을 수 없죠.'],
  ['"할머니는 1950년에 태어나 2020년 생일에 70세가 되셨다."', true, '만 나이로 딱 맞아요.'],
  ['"2월 30일에 이사했는데 눈이 많이 왔다."', false, '2월은 길어도 29일까지예요.'],
  ['"정사각형을 반으로 접으면 삼각형이 될 수 있다."', true, '대각선으로 접으면 돼요.'],
  ['"해가 지는 동해 바닷가에서 수평선 너머로 노을을 봤다."', false, '동해 바닷가의 수평선은 동쪽이라 해가 뜨는 쪽이에요.'],
]);
export const LieQuiz = () => <QuizGame slug="lie-detector-quiz" title="거짓말 탐지 퀴즈" hint="그럴듯한 문장 속에서 거짓을 가려내세요." bank={[...LIES, ...TRAPS]} />;

const FEED: Q[] = [
  { q: '물은 1기압에서 몇 도에 끓을까요?', o: ['100도', '90도', '110도'] },
  { q: '태양계에서 가장 큰 행성은?', o: ['목성', '토성', '해왕성'] },
  { q: '사람의 어른 이는 사랑니까지 모두 몇 개?', o: ['32개', '28개', '36개'] },
  { q: '넌센스! 세상에서 가장 뜨거운 과일은?', o: ['천도복숭아', '파인애플', '고추'], why: '천(1000)도니까요.' },
  { q: '넌센스! 왕이 넘어지면?', o: ['킹콩', '왕창', '왕눈이'] },
  { q: '넌센스! 자동차를 톡 하고 치면?', o: ['카톡', '차톡', '붕톡'] },
  { q: '넌센스! 오리가 얼면?', o: ['언덕', '아이스덕', '꽁꽁오리'], why: '언 덕(duck).' },
  { q: '넌센스! 딸기가 직장을 잃으면?', o: ['딸기시럽', '딸기잼', '딸기우유'], why: '실업(시럽)이에요.' },
  { q: '초성 ㅂㄷㄱ, 여름에 가는 곳은?', o: ['바닷가', '번데기', '방독면'], why: '파도가 치는 곳이죠.' },
  { q: '초성 ㄱㅊㅉㄱ, 음식은?', o: ['김치찌개', '고추전골', '갈치조림'] },
  { q: '초성 ㅌㄲ, 동물은?', o: ['토끼', '타조', '돼지'] },
  { q: '피아노 건반은 보통 모두 몇 개?', o: ['88개', '76개', '96개'] },
  { q: '올림픽 오륜기에 없는 색은?', o: ['보라', '초록', '검정'] },
  { q: '무지개의 가장 바깥쪽 색은?', o: ['빨강', '보라', '초록'] },
  { q: '체스에서 한 사람이 가진 폰은?', o: ['8개', '6개', '10개'] },
  { q: '세계에서 가장 넓은 바다는?', o: ['태평양', '대서양', '인도양'] },
  { q: '거미의 다리는 몇 개?', o: ['8개', '6개', '10개'], why: '그래서 거미는 곤충이 아니에요.' },
  { q: '훈민정음을 만든 왕은?', o: ['세종', '태종', '정조'] },
  { q: '1시간은 몇 초?', o: ['3600초', '6000초', '1440초'] },
  { q: '넌센스! 소가 웃는 소리를 세 글자로?', o: ['우하하', '음메메', '소웃음'], why: '우(牛)하하!' },
  { q: '넌센스! 세상에서 가장 가난한 왕은?', o: ['최저임금', '거지왕', '알뜰왕'], why: '임금은 임금이니까요.' },
  { q: '달이 지구를 한 바퀴 도는 데 걸리는 시간은?', o: ['약 27일', '약 7일', '약 365일'] },
  { q: '윷놀이에서 "모"가 나오면 몇 칸?', o: ['5칸', '4칸', '3칸'] },
  { q: '단풍잎이 국기에 있는 나라는?', o: ['캐나다', '스위스', '일본'] },
  { q: '꿀을 만드는 벌은?', o: ['일벌', '여왕벌', '수벌'] },
  { q: '사막에서 "배"라고 불리는 동물은?', o: ['낙타', '말', '당나귀'] },
  { q: '피의 색을 붉게 만드는 헤모글로빈에 든 금속은?', o: ['철', '구리', '아연'] },
  { q: '한 다스는 몇 개?', o: ['12개', '10개', '20개'] },
  { q: '초성 ㅅㅂ, 여름 과일은?', o: ['수박', '사과', '살구'] },
];

const SPELL: Q[] = ([
  ['오늘이 ___이에요.', '며칠', '몇일', '"몇일"은 없는 말이에요.'],
  ['감기가 다 ___.', '나았어요', '낳았어요', '병은 낫고, 아기는 낳아요.'],
  ['그러면 안 ___.', '돼요', '되요', '"되어요"를 줄이면 "돼요".'],
  ['___ 만이에요!', '오랜', '오랫', '"오랫동안"과 헷갈리지 마세요.'],
  ['내일 ___ 만나요.', '봬요', '뵈요', '"뵈어요"의 준말이에요.'],
  ['___ 없는 소리 하지 마.', '어이', '어의', '"어의"는 임금의 의사예요.'],
  ['문을 꼭 ___.', '잠갔어요', '잠궜어요', '기본형이 "잠그다"예요.'],
  ['김치를 ___.', '담갔어요', '담궜어요', '기본형이 "담그다"예요.'],
  ['친구를 만난 ___ 오래됐다.', '지', '것', '시간의 흐름은 "지".'],
  ['___ 일이야?', '웬', '왠', '"왠지"만 "왠"을 써요.'],
  ['___ 기분이 좋아.', '왠지', '웬지', '"왜인지"의 준말이에요.'],
  ['___ 먹고 하자.', '밥부터', '밥붙어', '"부터"는 시작을 나타내는 조사예요.'],
  ['꿈은 ___.', '이루어진다', '이루워진다'],
  ['___에 넣고 끓이세요.', '찌개', '찌게', '"찌다"에 "개"가 붙었어요.'],
  ['역할을 맡다 / 역활을 맡다 중 맞는 말은?', '역할', '역활'],
  ['그는 약속을 ___ 지킨다.', '반드시', '반듯이', '"반듯이"는 비뚤지 않게라는 뜻.'],
  ['선물을 ___ 보냈다.', '부쳐', '붙여', '편지나 짐은 부쳐요.'],
  ['설거지 / 설겆이 중 맞는 말은?', '설거지', '설겆이'],
  ['금세 / 금새 중 "바로"라는 뜻은?', '금세', '금새', '"금시에"의 준말이에요.'],
  ['일부러 / 일부로 중 맞는 말은?', '일부러', '일부로'],
] as string[][]).map(([q, a, b, why]) => ({ q, o: [a, b], why }));
export const SpellingQuiz = () => <QuizGame slug="spelling-quiz" title="헷갈리는 맞춤법" hint="둘 중 맞는 쪽을 고르세요." bank={SPELL} />;

const CAPITALS = '프랑스 파리,이탈리아 로마,스페인 마드리드,독일 베를린,호주 캔버라,캐나다 오타와,브라질 브라질리아,튀르키예 앙카라,이집트 카이로,태국 방콕,베트남 하노이,몽골 울란바토르,스위스 베른,포르투갈 리스본,그리스 아테네,핀란드 헬싱키,노르웨이 오슬로,스웨덴 스톡홀름,덴마크 코펜하겐,폴란드 바르샤바,오스트리아 빈,헝가리 부다페스트,체코 프라하,아일랜드 더블린,뉴질랜드 웰링턴,아르헨티나 부에노스아이레스,칠레 산티아고,페루 리마,케냐 나이로비,인도 뉴델리,네팔 카트만두,필리핀 마닐라,쿠바 아바나,모로코 라바트,아이슬란드 레이캬비크'.split(',').map((x) => x.split(' '));
const CAP_NOTE: Record<string, string> = { 호주: '시드니가 아니에요!', 캐나다: '토론토가 아니에요!', 브라질: '리우데자네이루가 아니에요!', 튀르키예: '이스탄불이 아니에요!', 스위스: '취리히가 아니에요!', 모로코: '카사블랑카가 아니에요!', 뉴질랜드: '오클랜드가 아니에요!' };
const capQs = (): Q[] => CAPITALS.map(([n, c]) => ({ q: `${n}의 수도는?`, o: [c, ...shuffle(CAPITALS.filter((x) => x[0] !== n)).slice(0, 3).map((x) => x[1])], why: CAP_NOTE[n] }));

const MORE: Q[] = ([
  ['지구에서 가장 높은 산은?', '에베레스트산', 'K2', '킬리만자로산'], ['한국에서 가장 높은 산은?', '한라산', '지리산', '설악산'],
  ['가장 가벼운 원소는?', '수소', '헬륨', '산소'], ['소금의 주성분은?', '염화 나트륨', '탄산 칼슘', '염화 칼륨'],
  ['개구리의 새끼는?', '올챙이', '굼벵이', '장구벌레'], ['말의 새끼는?', '망아지', '송아지', '강아지'],
  ['꿩의 새끼를 부르는 말은?', '꺼병이', '능소니', '고도리'], ['곰의 새끼를 부르는 말은?', '능소니', '꺼병이', '망아지'],
  ['정육면체의 모서리는 몇 개?', '12개', '8개', '6개'], ['삼각형 세 각의 합은?', '180도', '360도', '90도'],
  ['2의 10제곱은?', '1024', '1000', '2048'], ['가장 작은 소수는?', '2', '1', '3'],
  ['로마 숫자 X는?', '10', '5', '50'], ['로마 숫자 L은?', '50', '100', '500'],
  ['축구 한 팀은 경기장에 몇 명?', '11명', '9명', '10명'], ['배구 한 팀은 코트에 몇 명?', '6명', '5명', '7명'],
  ['농구 한 팀은 코트에 몇 명?', '5명', '6명', '7명'], ['야구에서 한 팀의 수비수는 몇 명?', '9명', '10명', '8명'],
  ['장기에서 한 사람이 가진 졸(병)은?', '5개', '4개', '6개'], ['바둑판은 가로세로 몇 줄?', '19줄', '17줄', '21줄'],
  ['광합성에 필요한 기체는?', '이산화 탄소', '질소', '수소'], ['공기에 가장 많은 기체는?', '질소', '산소', '이산화 탄소'],
  ['사람 몸에서 가장 큰 장기는?', '피부', '간', '폐'], ['사람의 갈비뼈는 보통 몇 쌍?', '12쌍', '10쌍', '14쌍'],
  ['태양에서 가장 가까운 행성은?', '수성', '금성', '지구'], ['고리가 가장 눈에 띄는 행성은?', '토성', '화성', '수성'],
  ['『홍길동전』의 지은이로 알려진 사람은?', '허균', '박지원', '김만중'], ['거북선을 이끈 조선의 장군은?', '이순신', '권율', '김시민'],
  ['모나리자를 그린 화가는?', '레오나르도 다빈치', '미켈란젤로', '라파엘로'], ['「별이 빛나는 밤」을 그린 화가는?', '반 고흐', '모네', '피카소'],
  ['첼로의 줄은 몇 개?', '4개', '5개', '6개'], ['가야금의 전통적인 줄 수는?', '12줄', '6줄', '10줄'],
  ['두부의 주재료는?', '콩', '쌀', '밀'], ['김을 만드는 재료는?', '해조류', '버섯', '곡물'],
  ['24절기 중 밤이 가장 긴 날은?', '동지', '하지', '추분'], ['팥죽을 쑤어 먹는 절기는?', '동지', '입춘', '단오'],
  ['1킬로미터는 몇 미터?', '1000미터', '100미터', '10000미터'], ['하루는 몇 분?', '1440분', '1240분', '2400분'],
  ['오징어의 다리는 모두 몇 개?', '10개', '8개', '12개'], ['곤충의 다리는 몇 개?', '6개', '8개', '4개'],
] as string[][]).map(([q, ...o]) => ({ q, o }));
/** 상식·넌센스·초성에 진실 거짓, 맞춤법, 수도까지 섞는다 */
export function QuizFeed() {
  const [bank] = useState(() => [...FEED, ...MORE, ...SPELL, ...LIES.map((x) => ({ ...x, q: `진실일까, 거짓일까?\n${x.q}` })), ...capQs()]);
  return <QuizGame endless slug="infinite-scroll-quiz" title="무한 퀴즈" hint="상식·넌센스·초성·맞춤법·수도가 섞여 나와요. 최근에 푼 문제는 나중에 나와요. 세 번 틀리면 끝!" bank={bank} />;
}
export function CapitalQuiz() {
  const [bank] = useState(capQs);
  return <QuizGame slug="capital-quiz" title="수도 맞히기" hint="나라 이름을 보고 수도를 고르세요." bank={bank} />;
}

/* ----------------------------- 초성 퀴즈·단어 맞추기 ----------------------------- */
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const chosung = (s: string) => [...s].map((c) => { const k = c.charCodeAt(0) - 0xac00; return k >= 0 && k < 11172 ? CHO[Math.floor(k / 588)] : c; }).join('');
const WORDS: [string, string][] = [
  ['동물', '고슴도치,코끼리,다람쥐,기린,하마,오징어,거북이,두더지,앵무새,캥거루,너구리,독수리'],
  ['음식', '떡볶이,비빔밥,냉면,삼겹살,김밥,칼국수,만두,잡채,순두부,호떡,붕어빵,라면'],
  ['물건', '냉장고,우산,칫솔,안경,베개,가위,세탁기,손전등,자전거,청소기,지우개,돋보기'],
  ['장소', '도서관,놀이터,수영장,편의점,미술관,공항,시장,병원,우체국,소방서,영화관,기차역'],
  ['자연', '무지개,소나기,은하수,폭포,사막,화산,갯벌,눈사람,단풍,고드름,번개,오로라'],
].flatMap(([k, l]) => l.split(',').map((w) => [k, w] as [string, string]));
export function ChosungQuiz() {
  const [cur, setCur] = useState(() => pick(WORDS));
  const [text, setText] = useState('');
  const [n, setN] = useState(0);
  const [msg, setMsg] = useState('초성만 보고 낱말을 맞혀 보세요.');
  const [best, submit] = useBest('chosung-quiz');
  const next = () => { setCur(pick(WORDS.filter((w) => w !== cur))); setText(''); };
  const go = (e: React.FormEvent) => {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    if (t === cur[1]) {
      setN(n + 1);
      submit(n + 1);
      setMsg(`${cur[1]}! 정답이에요.`);
      fx.ding(300);
      next();
    } else {
      setMsg(chosung(t) === chosung(cur[1]) ? '초성은 같지만 다른 낱말이에요.' : '아니에요. 다시!');
      fx.fail();
    }
  };
  return (
    <Shell title="초성 퀴즈" hint="연속으로 몇 개까지 맞힐 수 있을까요?" stats={[`연속 ${n}`, best !== null && `최고 ${best}`]}>
      <Box className="text-center"><p className="text-slate-300">{cur[0]}</p><p className="font-display mt-2 text-5xl tracking-widest text-amber-300">{chosung(cur[1])}</p></Box>
      <form onSubmit={go} className="flex gap-2"><input className={field} value={text} onChange={(e) => setText(e.target.value)} aria-label="정답" /><Btn kind="main" type="submit">확인</Btn></form>
      <Say>{msg}</Say>
      <Btn onClick={() => { setMsg(`정답은 "${cur[1]}"이었어요.`); if (n) logResult({ slug: 'chosung-quiz', title: '초성 퀴즈', kind: 'play', text: `연속 ${n}개`, score: n }); setN(0); next(); }}>모르겠어요</Btn>
    </Shell>
  );
}
export function WordGuess() {
  const [cur, setCur] = useState(() => pick(WORDS));
  const [open, setOpen] = useState(1);
  const [text, setText] = useState('');
  const [score, setScore] = useState(0);
  const [msg, setMsg] = useState('힌트가 적을수록 점수가 커요.');
  const [best, submit] = useBest('word-guessing');
  const hints = [`분류: ${cur[0]}`, `${cur[1].length}글자`, `초성: ${chosung(cur[1])}`, `첫 글자: ${cur[1][0]}`];
  const next = () => { setCur(pick(WORDS.filter((w) => w !== cur))); setOpen(1); setText(''); };
  const go = (e: React.FormEvent) => {
    e.preventDefault();
    if (text.trim() === cur[1]) {
      const got = score + (5 - open) * 10;
      setScore(got);
      submit(got);
      setMsg(`정답 "${cur[1]}"! ${(5 - open) * 10}점.`);
      fx.success();
      next();
    } else if (open < 4) { setOpen(open + 1); setMsg('아니에요. 힌트를 하나 더 드릴게요.'); }
    else {
      setMsg(`아쉬워요. 정답은 "${cur[1]}". 점수 ${score}점에서 끝났어요.`);
      logResult({ slug: 'word-guessing', title: '단어 맞추기', kind: 'play', text: `${score}점`, score });
      setScore(0);
      next();
    }
  };
  return (
    <Shell title="단어 맞추기" hint="힌트를 보고 낱말을 맞히세요. 힌트를 다 쓰고도 틀리면 점수가 0으로 돌아가요." stats={[`${score}점`, best !== null && `최고 ${best}점`]}>
      <ol className="space-y-2">{hints.map((h, i) => <li key={i} className={`rounded-lg px-4 py-3 text-sm ${i < open ? 'bg-slate-950 text-white' : 'border border-dashed border-slate-600 text-slate-400'}`}>{i < open ? h : `힌트 ${i + 1}`}</li>)}</ol>
      <form onSubmit={go} className="flex gap-2"><input className={field} value={text} onChange={(e) => setText(e.target.value)} aria-label="정답" /><Btn kind="main" type="submit">확인</Btn></form>
      <Say>{msg}</Say>
      {open < 4 && <Btn onClick={() => setOpen(open + 1)}>힌트 더 보기</Btn>}
    </Shell>
  );
}

/* ============================= 성향 테스트 엔진 ============================= */
interface Kind { name: string; text: string; color?: string }
function TestGame({ slug, title, hint, qs, kinds, decide }: { slug: string; title: string; hint: string; qs: [string, ...string[]][]; kinds: Kind[]; decide: (picks: number[]) => number }) {
  const [picks, setPicks] = useState<number[]>([]);
  const [done, setDone] = useState<Kind | null>(null);
  const choose = (k: number) => {
    const p = [...picks, k];
    setPicks(p);
    fx.flip();
    if (p.length === qs.length) {
      const r = kinds[Math.max(0, Math.min(kinds.length - 1, decide(p)))];
      setDone(r);
      logResult({ slug, title, kind: 'test', text: r.name });
      fx.success();
    }
  };
  return (
    <Shell title={title} hint={hint} stats={[done ? '결과' : `${picks.length + 1} / ${qs.length}`]}>
      {done ? (
        <div className="space-y-4">
          <div className="rounded-2xl border-4 bg-slate-950 p-6 text-center" style={{ borderColor: done.color ?? 'var(--c)' }}>
            {done.color && <div className="mx-auto mb-4 h-20 w-20 rounded-full" style={{ background: done.color }} />}
            <p className="font-display text-2xl text-white">{done.name}</p>
            <p className="mt-3 text-sm leading-relaxed text-slate-200">{done.text}</p>
          </div>
          <p className="text-center text-xs text-slate-300">재미로 보는 결과예요. 심리검사가 아니에요. 결과는 &quot;성향 테스트 결과 모음&quot;에 보관돼요.</p>
          <Btn kind="main" className="w-full" onClick={() => { setPicks([]); setDone(null); }}>다시 하기</Btn>
        </div>
      ) : (
        <div key={picks.length} className="animate-card-in space-y-3">
          <p className="rounded-xl bg-slate-950/70 p-5 text-center font-semibold">{qs[picks.length][0]}</p>
          {qs[picks.length].slice(1).map((o, k) => <Btn key={o} className="w-full text-left" onClick={() => choose(k)}>{o}</Btn>)}
          {picks.length > 0 && <Btn className="border-transparent text-slate-300" onClick={() => setPicks(picks.slice(0, -1))}>앞 질문으로</Btn>}
        </div>
      )}
    </Shell>
  );
}
const mostly = (p: number[]) => { const c = [0, 0, 0, 0]; p.forEach((k) => (c[k] += 1)); return c.indexOf(Math.max(...c)); };
export const QuirkyTest = () => (
  <TestGame slug="quirky-personality-test" title="엉뚱 성향 테스트" hint="여섯 질문으로 알아보는 나의 엉뚱한 정체" decide={mostly}
    qs={[
      ['엘리베이터에 혼자 탔다. 나는?', '거울 보고 표정 연습', '문 닫힘 버튼 연타', '가만히 층수 구경', '노래 한 소절'],
      ['치킨 마지막 한 조각이 남았다.', '가위바위보를 제안한다', '이미 내 입에 있다', '"너 먹어" 하고 본다', '한 마리 더 시킨다'],
      ['갑자기 하루가 비었다.', '안 가 본 동네로 간다', '밀린 일을 해치운다', '이불과 한 몸이 된다', '친구를 부른다'],
      ['길에서 고양이를 만나면?', '이름을 지어 준다', '사진부터 찍는다', '멀리서 눈인사', '야옹 하고 말을 건다'],
      ['냉장고를 연 이유는?', '새 조합을 실험하려고', '유통기한 점검', '그냥 열어 봤다', '누가 채워 놨나 보려고'],
      ['초능력을 하나 고른다면?', '동물과 대화', '시간 멈추기', '어디서나 숙면', '모두를 웃기기'],
    ]}
    kinds={[
      { name: '발명가 문어', text: '여덟 가지 생각을 동시에 해요. 그중 하나는 꼭 쓸모가 있습니다.' },
      { name: '번개 다람쥐', text: '빠르고 야무져요. 도토리를 어디 묻었는지만 기억하면 완벽합니다.' },
      { name: '명상하는 나무늘보', text: '서두르지 않아요. 그래도 결국 도착하는 신기한 재주가 있어요.' },
      { name: '축제의 앵무새', text: '있는 곳마다 소리가 커집니다. 주변이 덜 심심한 건 당신 덕분이에요.' },
    ]} />
);
export const ColorTest = () => (
  <TestGame slug="find-my-color" title="내 색깔 찾기" hint="끌리는 쪽을 고르면 오늘의 색을 알려 드려요." decide={(p) => { const [a, b] = [p.filter((_, i) => i % 2 === 0), p.filter((_, i) => i % 2 === 1)].map((x) => (x.reduce((s, v) => s + v, 0) > 1 ? 1 : 0)); return a * 4 + b * 2 + (p[0] ^ p[5]); }}
    qs={[
      ['지금 듣고 싶은 소리는?', '잔잔한 파도', '왁자지껄한 시장'],
      ['책상 위는?', '깔끔하게 비움', '좋아하는 것으로 가득'],
      ['여행 첫날 아침에는?', '숙소 근처 산책', '제일 유명한 곳으로'],
      ['선물을 고를 때는?', '오래 쓸 것', '보자마자 웃을 것'],
      ['비 오는 날은?', '집에서 차 한 잔', '일부러 밖으로'],
      ['오늘의 나에게 필요한 건?', '쉼', '자극'],
    ]}
    kinds={[
      { name: '새벽 남색', color: '#3b4a9c', text: '조용한 집중의 색. 혼자 있는 시간이 힘이 되는 날이에요.' },
      { name: '이슬 민트', color: '#7fe0c3', text: '맑고 가벼운 색. 새로 시작하기 좋아요.' },
      { name: '라벤더', color: '#b79cf0', text: '부드러운 상상의 색. 엉뚱한 생각을 적어 두세요.' },
      { name: '크림 노랑', color: '#ffe9a3', text: '다정한 색. 누군가에게 먼저 안부를 전해 보세요.' },
      { name: '숲 초록', color: '#3f8f5b', text: '꾸준한 색. 천천히 해도 자라고 있어요.' },
      { name: '한낮 하늘', color: '#4db8ff', text: '탁 트인 색. 가 보지 않은 길로 돌아가 보세요.' },
      { name: '노을 주황', color: '#ff8a4a', text: '따뜻한 활기의 색. 사람들과 있으면 더 빛나요.' },
      { name: '체리 빨강', color: '#e8335a', text: '용감한 색. 미루던 말을 할 수 있는 날이에요.' },
    ]} />
);
export const LazyTest = () => (
  <TestGame slug="laziness-index" title="생활 습관 밸런스 테스트" hint="진단이나 중독 검사가 아닌, 가벼운 농담 테스트예요." decide={(p) => { const s = p.reduce((a, b) => a + b, 0); return s <= 4 ? 0 : s <= 9 ? 1 : s <= 14 ? 2 : 3; }}
    qs={[
      ['눈 뜨고 휴대폰을 보기까지?', '한참 뒤', '10분 안', '눈 뜨는 동시에'],
      ['리모컨이 멀리 있다.', '가져온다', '발로 끌어온다', '보던 채널을 그냥 본다'],
      ['"5분만 더"의 실제 시간은?', '5분', '20분', '1시간 이상'],
      ['배터리가 10% 남았다.', '아직 넉넉하다', '충전기를 찾는다', '심장이 뛴다'],
      ['설거지는?', '바로 한다', '자기 전에', '컵이 떨어지면'],
      ['영상 하나만 보려다가?', '하나만 본다', '세 개쯤', '정신 차리니 새벽'],
      ['택배 상자는?', '바로 정리', '며칠 뒤', '가구가 되었다'],
      ['이 테스트를 하는 이유는?', '궁금해서', '심심해서', '할 일을 미루느라'],
    ]}
    kinds={[
      { name: '느긋함 지수 10%: 새벽형 로봇', text: '너무 부지런해요. 오늘은 10분쯤 아무것도 안 해도 됩니다.' },
      { name: '느긋함 지수 40%: 균형 잡힌 사람', text: '쉴 때 쉬고 할 때 하는 편이에요. 비결을 책으로 내 보세요.' },
      { name: '느긋함 지수 70%: 이불 수호자', text: '이불이 당신을 놓아주지 않는군요. 일단 발 하나만 꺼내 볼까요?' },
      { name: '느긋함 지수 95%: 전설의 나무늘보', text: '여기까지 누른 것만으로도 오늘 운동은 끝! 물 한 잔만 마시고 와요.' },
    ]} />
);

/* ----------------------------- 궁합 테스트 ----------------------------- */
const PAIR_QS: [string, string, string][] = [
  ['여행은?', '계획대로', '발길 닿는 대로'], ['치킨은?', '양념', '후라이드'], ['주말 아침은?', '늦잠', '산책'], ['연락은?', '전화', '문자'],
  ['영화는?', '웃긴 것', '무서운 것'], ['화가 나면?', '바로 말한다', '식힌 뒤 말한다'], ['라면은?', '꼬들꼬들', '푹 익힌'], ['선물은?', '깜짝 선물', '미리 물어보기'],
];
export function PairTest() {
  const [who, setWho] = useState<0 | 1 | 2>(0);
  const [ready, setReady] = useState(true);
  const [ans, setAns] = useState<[number[], number[]]>([[], []]);
  const same = PAIR_QS.filter((_, i) => ans[0][i] === ans[1][i]).length;
  const pct = 40 + Math.round((same / PAIR_QS.length) * 60);
  const choose = (k: number) => {
    const n: [number[], number[]] = [[...ans[0]], [...ans[1]]];
    n[who as 0 | 1].push(k);
    setAns(n);
    if (n[who as 0 | 1].length === PAIR_QS.length) {
      setWho(who === 0 ? 1 : 2);
      setReady(false);
      if (who === 1) {
        const s = PAIR_QS.filter((_, i) => n[0][i] === n[1][i]).length;
        logResult({ slug: 'chemistry-match-test', title: '궁합 테스트', kind: 'test', text: `궁합 ${40 + Math.round((s / PAIR_QS.length) * 60)}%` });
        fx.success();
      }
    }
  };
  const q = PAIR_QS[ans[who === 2 ? 1 : who].length];
  return (
    <Shell title="궁합 테스트" hint="한 기기로 둘이 번갈아 답해요. 답은 서로 보지 마세요!" stats={[who < 2 && `${who + 1}번째 사람`]}>
      {who === 2 ? (
        <div className="space-y-4">
          <p className="font-display text-center text-6xl text-amber-300">{pct}%</p>
          <Say>{same >= 6 ? '말하지 않아도 통하는 사이!' : same >= 3 ? '비슷하고도 다른, 심심할 틈 없는 사이.' : '정반대라서 새로운 걸 배우는 사이.'}</Say>
          <Box><ul className="space-y-1">{PAIR_QS.map(([x, a, b], i) => <li key={x}>{ans[0][i] === ans[1][i] ? '✅' : '🔀'} {x} {[a, b][ans[0][i]]} / {[a, b][ans[1][i]]}</li>)}</ul></Box>
          <Btn kind="main" className="w-full" onClick={() => { setWho(0); setAns([[], []]); setReady(true); }}>다시 하기</Btn>
        </div>
      ) : !ready ? (
        <Box className="text-center"><p>기기를 두 번째 사람에게 넘겨 주세요.</p><Btn kind="main" className="mt-3" onClick={() => setReady(true)}>받았어요</Btn></Box>
      ) : (
        <div className="space-y-3"><p className="rounded-xl bg-slate-950/70 p-5 text-center font-semibold">{q[0]}</p><div className="grid grid-cols-2 gap-2">{[q[1], q[2]].map((o, k) => <Btn key={o} onClick={() => choose(k)}>{o}</Btn>)}</div></div>
      )}
    </Shell>
  );
}

/* ----------------------------- 기억력 ----------------------------- */
const PADS = ['#ffd23f', '#ff6b9d', '#3ddc97', '#4fd8ff', '#b794ff', '#ff9b4a', '#8be04e', '#f5f3ff', '#e0564f'];
export function MemoryTest() {
  const [seq, setSeq] = useState<number[]>([]);
  const [at, setAt] = useState(0);
  const [lit, setLit] = useState(-1);
  const [phase, setPhase] = useState<'idle' | 'show' | 'input'>('idle');
  const [msg, setMsg] = useState('반짝이는 순서를 외워 똑같이 누르세요.');
  const [best, submit] = useBest('memory-sequence-test');
  const later = useLater();
  const show = (s: number[]) => {
    setSeq(s);
    setAt(0);
    setPhase('show');
    setMsg(`${s.length}단계, 잘 보세요.`);
    s.forEach((p, i) => {
      later(() => { setLit(p); fx.tick(p * 10 + 10); }, 500 + i * 550);
      later(() => setLit(-1), 850 + i * 550);
    });
    later(() => { setPhase('input'); setMsg('이제 눌러 보세요.'); }, 500 + s.length * 550);
  };
  const press = (p: number) => {
    if (phase !== 'input') return;
    setLit(p);
    later(() => setLit(-1), 150);
    if (seq[at] !== p) {
      const n = seq.length - 1;
      submit(n);
      logResult({ slug: 'memory-sequence-test', title: '기억력 테스트', kind: 'play', text: `${n}단계`, score: n });
      setPhase('idle');
      fx.fail();
      return setMsg(`틀렸어요. ${n}단계까지 외웠어요!`);
    }
    fx.tick(p * 10 + 10);
    if (at + 1 === seq.length) { setPhase('show'); setMsg('좋아요! 한 칸 더.'); later(() => show([...seq, rnd(9)]), 500); }
    else setAt(at + 1);
  };
  return (
    <Shell title="기억력 테스트" stats={[phase !== 'idle' && `${seq.length}단계`, best !== null && `최고 ${best}단계`]}>
      <div className="mx-auto grid max-w-xs grid-cols-3 gap-2" data-nofx>
        {PADS.map((c, i) => <button key={c} type="button" aria-label={`${i + 1}번 칸${lit === i ? ' 켜짐' : ''}`} onClick={() => press(i)} className="aspect-square rounded-xl border-2 border-slate-700 transition" style={{ background: c, opacity: lit === i ? 1 : 0.28, transform: lit === i ? 'scale(1.05)' : undefined }} />)}
      </div>
      <Say>{msg}</Say>
      {phase === 'idle' && <Btn kind="main" className="w-full" onClick={() => show([rnd(9)])}>시작</Btn>}
    </Shell>
  );
}

/* ----------------------------- 그림 보고 제목 짓기 ----------------------------- */
const makeArt = () => ({ hue: rnd(360), shapes: Array.from({ length: 9 }, () => ({ k: rnd(3), x: rnd(200), y: rnd(130), s: 12 + rnd(45), h: rnd(360), r: rnd(180) })) });
const BOT_T = [['잃어버린', '월요일의', '춤추는', '배고픈', '비밀스러운', '너무 이른', '3초 뒤의'], ['우산', '고양이', '회의', '바다', '소나기', '양말', '오후', '외계인'], ['', ' 제2번', ', 그 후', '의 꿈']];
const botTitle = () => `${pick(BOT_T[0])} ${pick(BOT_T[1])}${pick(BOT_T[2])}`;
export function TitlePicture() {
  const [art, setArt] = useState(makeArt);
  const [text, setText] = useState('');
  const [list, setList] = useState<string[]>([]);
  const [saved, setSaved] = useSaved<string[]>('titles', []);
  return (
    <Shell title="그림 보고 제목 짓기" hint="무작위로 그려진 그림에 제목을 붙이고, 봇들의 제목과 견주어 보세요." stats={[saved.length > 0 && `지은 제목 ${saved.length}개`]}>
      <svg viewBox="0 0 200 130" role="img" aria-label="무작위 추상화" className="w-full rounded-xl" style={{ background: `hsl(${art.hue} 45% 22%)` }}>
        {art.shapes.map((s, i) => {
          const p = { fill: `hsl(${s.h} 80% 62%)`, opacity: 0.85, transform: `rotate(${s.r} ${s.x} ${s.y})` };
          return s.k === 0 ? <circle key={i} cx={s.x} cy={s.y} r={s.s / 2} {...p} /> : s.k === 1 ? <rect key={i} x={s.x - s.s / 2} y={s.y - s.s / 3} width={s.s} height={s.s * 0.6} {...p} /> : <polygon key={i} points={`${s.x},${s.y - s.s / 2} ${s.x + s.s / 2},${s.y + s.s / 2} ${s.x - s.s / 2},${s.y + s.s / 2}`} {...p} />;
        })}
      </svg>
      {list.length ? (
        <>
          <Box><ol className="list-decimal space-y-1 pl-5">{list.map((t, i) => <li key={i} className={i === 0 ? 'font-bold text-amber-300' : ''}>{t}{i === 0 ? ' (내 제목)' : ' (봇)'}</li>)}</ol></Box>
          <Btn kind="main" className="w-full" onClick={() => { setArt(makeArt()); setList([]); setText(''); }}>다음 그림</Btn>
        </>
      ) : (
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); const t = text.trim().slice(0, 40); if (!t) return; setList([t, botTitle(), botTitle(), botTitle()]); setSaved((p) => [t, ...p].slice(0, 50)); logResult({ slug: 'title-the-picture', title: '그림 보고 제목 짓기', kind: 'make', text: t }); }}>
          <input className={field} value={text} maxLength={40} onChange={(e) => setText(e.target.value)} aria-label="그림 제목" placeholder="이 그림의 제목은…" />
          <Btn kind="main" type="submit">붙이기</Btn>
        </form>
      )}
      {saved.length > 0 && <Box><p className="mb-1 font-semibold">내가 지은 제목</p>{saved.slice(0, 5).join(' · ')}</Box>}
    </Shell>
  );
}

/* ----------------------------- 생존 시나리오 ----------------------------- */
interface Ev { t: string; c: [string, number, number, number, string][] } // 체력, 식량, 희망
const EVENTS: Ev[] = [
  { t: '무인도에서 눈을 떴다. 해변에 상자가 떠밀려 왔다.', c: [['열어 본다', 0, 25, 10, '통조림이 들어 있었다!'], ['그늘부터 찾는다', 10, 0, 0, '뜨거운 볕을 피했다.']] },
  { t: '먹구름이 몰려온다.', c: [['나뭇잎으로 지붕을 만든다', -5, 0, 10, '젖지 않고 밤을 보냈다.'], ['빗물을 모은다', -10, 20, 5, '몸은 젖었지만 마실 물이 생겼다.']] },
  { t: '숲에서 바스락 소리가 난다.', c: [['막대기를 들고 다가간다', -5, 15, 5, '멧돼지가 도망치며 과일을 흘렸다.'], ['조용히 물러난다', 0, -10, -5, '아무 일도 없었다. 배가 고프다.']] },
  { t: '처음 보는 버섯이 잔뜩 자라 있다.', c: [['먹지 않는다', 0, -10, 5, '모르는 버섯은 먹지 않는 게 맞다.'], ['조금만 먹어 본다', -35, 5, -10, '배탈이 심하게 났다.']] },
  { t: '멀리 배가 지나간다!', c: [['연기를 피운다', -5, -5, 20, '배는 지나갔지만 방향을 알아냈다.'], ['헤엄쳐 간다', -30, 0, -10, '물살이 세서 돌아왔다.']] },
  { t: '원숭이가 식량을 훔쳐 간다.', c: [['쫓아간다', -10, 5, 5, '식량을 되찾고 바나나 나무도 찾았다.'], ['그냥 둔다', 0, -20, 0, '식량이 줄었다.']] },
  { t: '발목을 삐끗했다.', c: [['하루 쉰다', 15, -15, 0, '부기가 가라앉았다.'], ['참고 움직인다', -20, 10, 0, '물고기를 잡았지만 발이 더 아프다.']] },
  { t: '밤하늘에 별이 쏟아진다.', c: [['노래를 부른다', 0, -5, 20, '왠지 괜찮을 것 같다.'], ['일찍 잔다', 15, -5, 0, '푹 잤다.']] },
  { t: '바닷가에서 그물을 주웠다.', c: [['물고기를 잡는다', -5, 25, 5, '오늘은 잔치다!'], ['그물 침대를 만든다', 15, -5, 10, '허리가 편하다.']] },
  { t: '일기장 첫 장에 무엇을 쓸까?', c: [['"오늘도 살아남았다"', 0, -5, 15, '글로 쓰니 마음이 단단해진다.'], ['먹고 싶은 음식 목록', 0, -5, 5, '더 배고파졌지만 즐거웠다.']] },
];
export function Survival() {
  const start = () => ({ hp: 70, food: 50, hope: 50, day: 0, order: shuffle(EVENTS), log: '' });
  const [s, setS] = useState(start);
  const [best, submit] = useBest('survival-scenario');
  const DAYS = 8;
  const dead = s.hp <= 0 ? '체력이 바닥났다.' : s.food <= 0 ? '식량이 떨어졌다.' : s.hope <= 0 ? '희망을 잃었다.' : '';
  const over = !!dead || s.day >= DAYS;
  const go = (c: Ev['c'][number]) => {
    const n = { ...s, hp: Math.min(100, s.hp + c[1] - 4), food: Math.min(100, s.food + c[2] - 8), hope: Math.min(100, s.hope + c[3] - 4), day: s.day + 1, log: c[4] };
    setS(n);
    const fail = n.hp <= 0 || n.food <= 0 || n.hope <= 0;
    if (fail || n.day >= DAYS) {
      submit(n.day);
      logResult({ slug: 'survival-scenario', title: '생존 시나리오', kind: 'play', text: fail ? `${n.day}일 버팀` : '구조 성공', score: n.day });
      if (fail) fx.fail(); else fx.success();
    }
  };
  return (
    <Shell title="생존 시나리오" hint="무인도에서 여덟 날을 버티면 구조대가 와요." stats={[`${Math.min(s.day + 1, DAYS)}일째`, best !== null && `최고 ${best}일`]}>
      <div className="grid gap-3 sm:grid-cols-3"><Bar label="체력" value={Math.max(0, s.hp)} color="#ff6b9d" /><Bar label="식량" value={Math.max(0, s.food)} color="#ffd23f" /><Bar label="희망" value={Math.max(0, s.hope)} color="#4fd8ff" /></div>
      <Say>{s.log}</Say>
      {over ? (
        <Box className="text-center"><p className="text-lg font-bold">{dead ? `${dead} ${s.day}일을 버텼어요.` : '헬리콥터 소리! 구조됐어요.'}</p><Btn kind="main" className="mt-3" onClick={() => setS(start())}>다시 도전</Btn></Box>
      ) : (
        <><Box className="text-center text-base">{s.order[s.day].t}</Box><Row className="[&>*]:flex-1">{s.order[s.day].c.map((c) => <Btn key={c[0]} onClick={() => go(c)}>{c[0]}</Btn>)}</Row></>
      )}
    </Shell>
  );
}
