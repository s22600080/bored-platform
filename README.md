# BORED?

심심함을 재미로 바꾸는 인터랙티브 웹 플랫폼. 서버·DB 없이 브라우저와 localStorage만으로 동작하는 정적 사이트입니다. 기획 요약은 [PRD.md](PRD.md)를 보세요.

**라이브 데모**: https://bored-platform.vercel.app

<p>
  <img src="docs/store/1.png" alt="오늘의 도전이 보이는 홈 화면" width="240">
  <img src="docs/store/3.png" alt="벽돌 깨기 게임 화면" width="240">
</p>

## 실행

```
npm install
npm run dev          # 개발 서버 http://localhost:3000
npm run build        # 정적 파일을 out/ 에 생성
npx serve out        # 빌드 결과 미리보기 (또는 out/ 을 아무 정적 호스팅에 올리기)
npm run lint
npm test             # 게임 규칙, 목록, 종이 UI·오프라인 계약 시험
npm run typecheck    # TypeScript 검사
npx playwright-core install chromium
npm run test:ui      # build 후: 전체 정적 게임·페이지 및 모바일 글자 확대 검사
```

Node.js 22 이상을 권장합니다. 로컬 Chromium이 있으면 `CHROME_PATH`로 지정할 수도 있습니다.

## 앱으로 설치해서 쓰기 (PWA)

- 스마트폰: Chrome/Safari에서 열고 "홈 화면에 추가"(또는 주소창의 설치 버튼)를 누르면 앱처럼 실행됩니다.
- 한 번 열어 두면 인터넷이 없어도 홈, 탐색, 기록과 기본 콘텐츠 9종이 실행됩니다. 나머지는 한 번 열어 본 것부터 오프라인에서도 됩니다. (서비스 워커 `public/sw.js`)
- 배포할 때마다 `public/sw.js`의 `VERSION`을 올리면 이전 저장본이 정리됩니다.
- 설치/오프라인은 운영 빌드(`out/`)를 HTTPS 또는 localhost로 서비스할 때 동작합니다. 개발 서버(`npm run dev`)에서는 꺼져 있습니다.
- 사이트를 `/하위경로/`에 배포한다면 `manifest.webmanifest`의 `start_url`·`scope`와 `sw.js`의 경로를 맞춰야 합니다.

## 안드로이드 앱

`android/`는 빌드한 사이트(`out/`)를 통째로 담은 앱입니다. 인터넷은 "앱과 웹 잇기"(`public/link.js`, `src/lib/link.ts`)를 켰을 때만 쓰고, 하루 한 번 알림과 홈 화면 위젯이 있습니다.

- 만들기: `npm run build` 다음 `gradle -p android assembleDebug` (Android SDK 필요). `main`으로 보내는 PR과 `main` 변경을 GitHub이 만들고 API 34·36 에뮬레이터에서 시험합니다. PR에서는 배포용 `app-build` 가지를 덮어쓰지 않습니다.
- 웹과 앱의 연결: `src/lib/app.ts`(앱 기능 부르기), `src/lib/transfer.ts`(기록 옮기기 링크), `src/lib/daily.ts`(오늘의 도전, 연속 기록)
- 스토어 문구와 올리는 순서: [docs/STORE.md](docs/STORE.md)

## 콘텐츠: 공개 110개 (전체 120개 가운데 내기 게임 10개는 공개 화면에서 뺌)

| 묶음 파일 (`src/components/games/`) | 내용 | 개수 |
| --- | --- | --- |
| 개별 파일 9개 | 뽁뽁이, 의미 없는 버튼, 밸런스 게임, 1분 추리, 심해 탐험, 반응속도, 질문 카드, 계산기, 멍 때리기 | 9 |
| `bet.tsx` | 섯다, 파이브 카드 포커, 인디언 포커, 블랙잭, 바카라, 구슬 홀짝, 하이로우, 슬롯, 룰렛, 동물 경주 | 10 |
| `bots.tsx` | 오목, 오델로, 사목, 틱택토, 묵찌빠, 숫자야구, 서른하나, 도둑잡기, 배 찾기, 주사위 요트 | 10 |
| `arcade.tsx` | 숫자 합치기, 장애물, 뱀, 벽돌, 리듬, 지뢰찾기, 스도쿠 등 | 20 |
| `quiz.tsx` / `gen.tsx` | 퀴즈·성향 테스트 / 생성기·추천·탐험 | 13 / 13 |
| `sim.tsx` / `create.tsx` / `life.tsx` | 장난감·시뮬레이션 / 창작 / 휴식·기록·성장 | 15 / 10 / 20 |

카드·보드게임 규칙은 `src/lib/rules.ts`에 모아 두고 `npm test`로 시험합니다.

### 서버가 없어서 이렇게 했습니다

- 실시간 투표, 공동 목표, 활동 지도, 주간 랭킹의 상대는 모두 **가상의 봇**이고, 화면에도 그렇게 적었습니다.
- 상담소와 시·가사는 AI가 아니라 준비된 규칙으로 답하는 봇입니다. 상담소에 위험한 말이 들어오면 농담 대신 109를 안내합니다.
- 낙서, 편지, 일기는 이 기기에만 저장됩니다.

### 콩을 거는 게임 10종: 공개하기 전에

콩은 사이트 안에서만 쓰는 점수이며 사거나 돈으로 바꿀 수 없습니다. 그래도 화투·카드·카지노의 **베팅을 흉내 낸 게임은 국내에서 공개하기 전에 게임물관리위원회 등급분류가 필요할 수 있습니다.** 비영리 개인 창작 게임의 면제에도 청소년이용불가 기준에 해당하는 게임은 빠집니다. 확인하기 전에는 Vercel 환경 변수 `NEXT_PUBLIC_BETTING_GAMES=off`로 두고 배포하세요. 목록과 페이지에서 10종이 모두 빠집니다.

## 구조

```
src/
├── app/            홈, explore, play/[slug], mission, space, history, move, privacy
├── components/     Navbar, EscapeButton, ContentCard, FavoriteButton, games/*
├── data/           contents.ts(카탈로그), mysteryCases.ts, explorationZones.ts
└── hooks/          useUserProgress.ts (localStorage 저장소, 모든 화면이 공유)
```

## 새 콘텐츠 추가하는 법

1. 어울리는 묶음 파일에 컴포넌트를 만든다. 화면 틀, 저장, 캔버스는 `kit.tsx`에 있다.
2. `src/components/games/registry.tsx`에 slug와 컴포넌트를 한 줄 더한다.
3. `src/data/contents.ts`에 항목을 더한다. 둘 중 하나라도 빠지면 `npm test`가 실패한다.

## 데이터 저장

- 최근 기록, 즐겨찾기, 방문 카테고리, 최고 기록, 미션 달성, 공간 테마를 `localStorage`(`bored_platform_progress_v1`)에 저장합니다.
- 게임별 진행은 `bored_game_v1:이름`에 따로 저장하고, 백업·복원·초기화에는 함께 들어갑니다. (`src/lib/gameStore.ts`)
- 저장된 값은 읽을 때마다 형식을 검사하고, 손상된 데이터는 초기화하면서 원본을 따로 보관합니다.
- 나의 기록 화면에서 백업 파일 내보내기/가져오기, 초기화(확인 + 되돌리기)를 할 수 있습니다.
- 브라우저 데이터를 지우면 기록도 사라집니다. 기기를 옮길 때는 백업 파일을 사용하세요.

## 배포

정적 내보내기(`output: 'export'`)라 서버가 필요 없습니다. Vercel에 저장소를 Import하면 Next.js로 자동 인식됩니다(`vercel.json`에 서비스 워커/매니페스트 헤더 포함). 업데이트할 때는 `public/sw.js`의 `VERSION`을 올리세요. push마다 GitHub Actions(`.github/workflows/ci.yml`)가 lint, typecheck, test, build와 Chromium UI 회귀 검사를 확인합니다.

## 라이선스

<!-- 라이선스를 정한 뒤 LICENSE 파일을 추가하고 이 줄을 해당 내용으로 바꾸세요. -->
현재 별도 라이선스를 부여하지 않았습니다. 저장소 공개만으로 코드의 재사용·수정·재배포를 허가하는 것은 아닙니다. 코드와 자료의 권리 관계를 확인한 뒤 라이선스를 결정할 예정입니다.
