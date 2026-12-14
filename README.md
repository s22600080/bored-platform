# BORED?

심심함을 재미로 바꾸는 인터랙티브 웹 플랫폼. 서버·DB 없이 브라우저와 localStorage만으로 동작하는 정적 사이트입니다. 기획 요약은 [PRD.md](PRD.md)를 보세요.

**라이브 데모**: https://bored-platform.vercel.app

<!-- TODO: 홈 화면, 게임 화면 스크린샷을 docs/screenshots/에 넣고 아래 주석을 풀어 주세요.
![홈](docs/screenshots/home.png)
![게임 화면](docs/screenshots/game.png)
-->

## 실행

```
npm install
npm run dev          # 개발 서버 http://localhost:3000
npm run build        # 정적 파일을 out/ 에 생성
npx serve out        # 빌드 결과 미리보기 (또는 out/ 을 아무 정적 호스팅에 올리기)
npm run lint
```

Node.js 20 이상을 권장합니다.

## 앱으로 설치해서 쓰기 (PWA)

- 스마트폰: Chrome/Safari에서 열고 "홈 화면에 추가"(또는 주소창의 설치 버튼)를 누르면 앱처럼 실행됩니다.
- 한 번 열어 두면 인터넷이 없어도 홈, 탐색, 기록과 준비된 콘텐츠 9종이 실행됩니다. (서비스 워커 `public/sw.js`)
- 배포할 때마다 `public/sw.js`의 `VERSION`을 올리면 이전 저장본이 정리됩니다.
- 설치/오프라인은 운영 빌드(`out/`)를 HTTPS 또는 localhost로 서비스할 때 동작합니다. 개발 서버(`npm run dev`)에서는 꺼져 있습니다.
- 사이트를 `/하위경로/`에 배포한다면 `manifest.webmanifest`의 `start_url`·`scope`와 `sw.js`의 경로를 맞춰야 합니다.
- 스토어 앱(Google Play·App Store)이 필요하면 이 정적 사이트를 Capacitor로 감싸는 방법을 쓸 수 있습니다.

## 지금 바로 즐길 수 있는 콘텐츠 (9종)

| 번호 | 콘텐츠 | 파일 |
| --- | --- | --- |
| 01 | 뽁뽁이 무한 터뜨리기 | `components/games/BubbleWrap.tsx` |
| 04 | 의미 없는 버튼 100단계 | `components/games/UselessButton.tsx` |
| 08 | 극단 밸런스 게임 | `components/games/BalanceGame.tsx` |
| 09 | 1분 밀실·알리바이 추리 | `components/games/MysteryQuiz.tsx` (`data/mysteryCases.ts`) |
| 21 | 심해·우주·지하 탐험 | `components/games/DeepSea.tsx` (`data/explorationZones.ts`) |
| 34 | 반응속도 게임 | `components/games/ReactionGame.tsx` |
| 4-1-1 | 랜덤 질문 카드 | `components/games/RandomQuestion.tsx` |
| 4-1-7 | 쓸데없는 계산기 | `components/games/UselessCalculator.tsx` (`lib/uselessStats.ts`) |
| 4-3-1 | 멍 때리기 화면 | `components/games/ZoneOut.tsx` |

나머지 카탈로그 항목은 `isReady: false`("곧 오픈")로 등록되어 있습니다.

## 구조

```
src/
├── app/            홈, explore, play/[slug], mission, space, history
├── components/     Navbar, EscapeButton, ContentCard, FavoriteButton, games/*
├── data/           contents.ts(카탈로그), mysteryCases.ts, explorationZones.ts
└── hooks/          useUserProgress.ts (localStorage 저장소, 모든 화면이 공유)
```

## 새 콘텐츠 추가하는 법

1. `src/components/games/새콘텐츠.tsx` 컴포넌트를 만든다.
2. `src/components/games/GameRenderer.tsx`의 `switch`에 slug를 연결한다.
3. `src/data/contents.ts`에서 해당 항목의 `isReady`를 `true`로 바꾼다.

## 데이터 저장

- 최근 기록, 즐겨찾기, 방문 카테고리, 최고 기록, 미션 달성, 공간 테마를 `localStorage`(`bored_platform_progress_v1`)에 저장합니다.
- 저장된 값은 읽을 때마다 형식을 검사하고, 손상된 데이터는 초기화하면서 원본을 따로 보관합니다.
- 나의 기록 화면에서 백업 파일 내보내기/가져오기, 초기화(확인 + 되돌리기)를 할 수 있습니다.
- 브라우저 데이터를 지우면 기록도 사라집니다. 기기를 옮길 때는 백업 파일을 사용하세요.

## 배포

정적 내보내기(`output: 'export'`)라 서버가 필요 없습니다. Vercel에 저장소를 Import하면 Next.js로 자동 인식됩니다(`vercel.json`에 서비스 워커/매니페스트 헤더 포함). 업데이트할 때는 `public/sw.js`의 `VERSION`을 올리세요. push마다 GitHub Actions(`.github/workflows/ci.yml`)가 lint와 build를 확인합니다.

## 라이선스

<!-- 라이선스를 정한 뒤 LICENSE 파일을 추가하고 이 줄을 해당 내용으로 바꾸세요. -->
현재 별도 라이선스를 부여하지 않았습니다. 저장소 공개만으로 코드의 재사용·수정·재배포를 허가하는 것은 아닙니다. 코드와 자료의 권리 관계를 확인한 뒤 라이선스를 결정할 예정입니다.
