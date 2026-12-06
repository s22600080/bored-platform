export type ExplorationMode = 'ocean' | 'space' | 'underground';

export interface ExplorationZone {
  id: string;
  mode: ExplorationMode;
  minVal: number;
  maxVal: number;
  unit: string;
  title: string;
  subtitle: string;
  pressureOrTemp: string;
  summary: string;
  logNote: string;
  accentHex: string;
}

export const EXPLORATION_ZONES: ExplorationZone[] = [
  // 1. 심해 (단위: m, 0 ~ 11,000m)
  {
    id: 'ocean-sunlight',
    mode: 'ocean',
    minVal: 0,
    maxVal: 200,
    unit: 'm',
    title: '표층광역 (Sunlight Zone)',
    subtitle: '햇빛이 닿는 푸른 바닷물 상층부',
    pressureOrTemp: '최대 21기압 · 15~30°C',
    summary: '광합성이 활발하게 일어나고 정어리 떼, 돌고래, 산호초 등 대부분의 해양 생물이 살아갑니다.',
    logNote: '수면의 파도가 부서지며 은빛 빛줄기가 아래로 뻗어 내립니다.',
    accentHex: '#0284c7',
  },
  {
    id: 'ocean-twilight',
    mode: 'ocean',
    minVal: 201,
    maxVal: 1000,
    unit: 'm',
    title: '중심해층 (Twilight Zone)',
    subtitle: '희미한 푸른빛만 남는 박명 지대',
    pressureOrTemp: '21~101기압 · 4~10°C',
    summary: '식물성 플랑크톤이 자라기 어렵고, 스스로 빛을 내는 생물발광 어류와 오징어류가 등장합니다.',
    logNote: '조명을 끄면 어둠 속에서 푸른 점멸 신호들이 스쳐 지나갑니다.',
    accentHex: '#1d4ed8',
  },
  {
    id: 'ocean-midnight',
    mode: 'ocean',
    minVal: 1001,
    maxVal: 4000,
    unit: 'm',
    title: '심해층 (Midnight Zone)',
    subtitle: '자연광이 완전히 사라진 칠흑의 공간',
    pressureOrTemp: '101~400기압 · 2~4°C',
    summary: '수온이 낮고 먹이가 희박해 대사 속도를 늦춘 생물들이 서식합니다. 위에서 떨어지는 해양설이 주요 영양원입니다.',
    logNote: '수압이 손톱 면적당 수백 kg 단위로 짓누르기 시작합니다.',
    accentHex: '#1e1b4b',
  },
  {
    id: 'ocean-abyss-trench',
    mode: 'ocean',
    minVal: 4001,
    maxVal: 11000,
    unit: 'm',
    title: '초심해 해구대 (Hadal Trench)',
    subtitle: '해저 협곡 끝자락의 극한 고압 영역',
    pressureOrTemp: '400~1,100기압 · 1~3°C',
    summary: '마리아나 해구 같은 초심해 구간으로, 고압에 적응한 심해 amphipod와 심해어만 버틸 수 있습니다.',
    logNote: '바다 밑바닥의 고요가 극단적인 압력과 함께 내려앉습니다.',
    accentHex: '#090d16',
  },

  // 2. 우주 (단위: km 고도 기준, 0 ~ 400,000km)
  {
    id: 'space-karman',
    mode: 'space',
    minVal: 0,
    maxVal: 100,
    unit: 'km',
    title: '카르만 라인 진입권',
    subtitle: '대기권과 우주의 경계선',
    pressureOrTemp: '극희박 대기 · -50~0°C',
    summary: '공기역학적 양력만으로 비행하기 어려워지고 궤도 비행의 조건이 만들어지는 경계 구간입니다.',
    logNote: '하늘이 짙은 남색에서 검은 우주로 빠르게 젖어듭니다.',
    accentHex: '#2563eb',
  },
  {
    id: 'space-leo',
    mode: 'space',
    minVal: 101,
    maxVal: 2000,
    unit: 'km',
    title: '저지구궤도 (LEO)',
    subtitle: '국제우주정거장(ISS)과 인공위성의 무대',
    pressureOrTemp: '미소중력 · -120~+120°C',
    summary: '약 90분마다 지구를 한 바퀴 돌며, 태양광과 지구 그림자를 오가며 극심한 온도 차를 겪습니다.',
    logNote: '곡선으로 휘어진 지구의 대기층이 얇은 푸른 띠처럼 빛납니다.',
    accentHex: '#4f46e5',
  },
  {
    id: 'space-cislunar',
    mode: 'space',
    minVal: 2001,
    maxVal: 384400,
    unit: 'km',
    title: '지구-달 항로 (Cislunar Space)',
    subtitle: '반알렌 복사대를 지나 달 궤도로 향하는 심우주 초입',
    pressureOrTemp: '진공 · 방사선 노출 증가',
    summary: '지구 자기장의 보호를 벗어나며, 달까지 약 38만 km를 가로지르는 항행 구간입니다.',
    logNote: '지구가 점점 작은 구슬처럼 멀어지고 달의 크레이터가 선명해집니다.',
    accentHex: '#312e81',
  },

  // 3. 지하 (단위: m 깊이 기준, 0 ~ 6,371km)
  {
    id: 'under-soil-cave',
    mode: 'underground',
    minVal: 0,
    maxVal: 1000,
    unit: 'm',
    title: '표토·석회암 동굴대',
    subtitle: '나무뿌리, 지하수, 카르스트 동굴이 이어지는 상부 지각',
    pressureOrTemp: '약 1~30MPa · 10~35°C',
    summary: '토양 미생물과 동굴 생태계가 나타나며, 지표수의 침투로 종유석과 지하 하천이 형성됩니다.',
    logNote: '물방울 떨어지는 소리가 좁은 암반 통로를 따라 울립니다.',
    accentHex: '#78350f',
  },
  {
    id: 'under-deep-crust',
    mode: 'underground',
    minVal: 1001,
    maxVal: 35000,
    unit: 'm',
    title: '심부 지각 (Deep Crust)',
    subtitle: '초고온·고압 암석층과 지열 구배 구간',
    pressureOrTemp: '최대 ~1GPa · 100~600°C',
    summary: '깊이가 깊어질수록 온도와 압력이 빠르게 오르며, 화강암·현무암 계열 암석의 물성이 바뀝니다.',
    logNote: '지열 센서가 가파른 온도 상승 곡선을 기록합니다.',
    accentHex: '#451a03',
  },
  {
    id: 'under-mantle-core',
    mode: 'underground',
    minVal: 35001,
    maxVal: 6371000,
    unit: 'm',
    title: '맨틀 및 지구 중심핵',
    subtitle: '대류하는 맨틀과 외핵·내핵으로 이어지는 행성 심부',
    pressureOrTemp: '수십~360GPa · 1,000~5,000°C 이상',
    summary: '고체처럼 행동하지만 긴 지질 시간에 걸쳐 느리게 대류하는 맨틀 아래, 액체 외핵의 대류가 지구 자기장을 만듭니다.',
    logNote: '행성 내부의 열과 압력이 거대한 순환을 이루고 있습니다.',
    accentHex: '#7f1d1d',
  },
];
