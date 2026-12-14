export interface MysteryClue {
  id: string;
  label: string;
  detail: string;
}

export interface MysterySuspect {
  id: string;
  name: string;
  role: string;
  alibi: string;
  contradictionHint: string;
}

export interface MysteryCase {
  id: string;
  title: string;
  timeLimitSec: number;
  summary: string;
  clues: MysteryClue[];
  suspects: MysterySuspect[];
  culpritId: string;
  explanation: string;
}

export const MYSTERY_CASES: MysteryCase[] = [
  {
    id: 'case-01-locked-study',
    title: '눈 내린 서재의 만년필 도난',
    timeLimitSec: 60,
    summary:
      '오후 9시 40분, 창문이 닫힌 2층 서재에서 한정판 만년필이 사라졌습니다. 복도 CCTV에는 서재 문으로 드나든 사람이 보이지 않습니다.',
    clues: [
      {
        id: 'c1',
        label: '단서 1 · 복도 CCTV',
        detail:
          '9시 10분에 박민재가 서재에서 나오는 모습이 찍혔고, 9시 40분 신고 때까지 서재 문은 다시 열리지 않았습니다. 조카 윤서하는 9시부터 복도에서 계속 책을 읽고 있었습니다.',
      },
      {
        id: 'c2',
        label: '단서 2 · 창문',
        detail:
          '집사가 9시 10분에 점검했을 때 서재 창문은 환기를 위해 열려 있었습니다. 9시 40분에는 닫혀 있었고, 잠금장치는 걸려 있지 않았습니다.',
      },
      {
        id: 'c3',
        label: '단서 3 · 배수관',
        detail: '2층 외벽 배수관 아래의 눈이 뭉개져 있고, 서재 창틀에는 젖은 흙이 묻어 있었습니다.',
      },
      {
        id: 'c4',
        label: '단서 4 · 주방 인터폰',
        detail: '9시 15분과 9시 35분에 주방 인터폰으로 집사가 응답한 기록이 있습니다.',
      },
    ],
    suspects: [
      {
        id: 's1',
        name: '강도현',
        role: '집사',
        alibi: '오후 8시부터 10시까지 1층 주방에서 차를 끓이며 혼자 있었습니다.',
        contradictionHint: '주방 인터폰 기록과 비교해 보세요.',
      },
      {
        id: 's2',
        name: '윤서하',
        role: '조카',
        alibi: '오후 9시부터 서재 옆 복도에서 책을 읽었고, 서재 문은 계속 닫혀 있었습니다.',
        contradictionHint: '복도 CCTV가 이 진술을 어떻게 뒷받침하는지 보세요.',
      },
      {
        id: 's3',
        name: '박민재',
        role: '수집가',
        alibi: '오후 9시 10분에 서재를 나간 뒤 한 번도 들어가지 않았으며, 창문은 9시 20분에 닫았습니다.',
        contradictionHint: '나간 시각과 창문을 닫은 시각을 나란히 놓아 보세요.',
      },
    ],
    culpritId: 's3',
    explanation:
      '박민재는 9시 10분에 서재를 나간 뒤 다시 들어가지 않았다면서, 9시 20분에 창문을 닫았다고 말했습니다. 두 진술은 함께 성립할 수 없습니다. 문으로는 아무도 드나들지 않았으니(CCTV) 그는 배수관을 타고 창문으로 들어가 범행한 뒤 창문을 닫은 것입니다.',
  },
  {
    id: 'case-02-midnight-server',
    title: '정전된 연구실의 로그 삭제',
    timeLimitSec: 60,
    summary:
      '자정 12시 05분에 건물 전체가 3분간 정전되었고, 불이 들어온 직후 핵심 실험 데이터가 삭제된 것이 발견되었습니다. 연구실은 등록된 카드 3개로만 열 수 있습니다.',
    clues: [
      {
        id: 'm1',
        label: '단서 1 · UPS 배터리',
        detail: '연구실 워크스테이션에는 15분간 버티는 무정전 전원장치(UPS)가 연결되어 있어 정전 중에도 작동했습니다.',
      },
      {
        id: 'm2',
        label: '단서 2 · 출입 기록',
        detail: '최은지는 11시 50분에 퇴실했습니다. 한지훈의 퇴실 기록은 없고, 오세린은 오늘 연구실에 들어간 기록이 없습니다.',
      },
      {
        id: 'm3',
        label: '단서 3 · 커피 머신',
        detail: '12시 04분에 추출된 에스프레소 잔이 연구실 책상 위에 따뜻한 채로 남아 있었습니다.',
      },
      {
        id: 'm4',
        label: '단서 4 · 휴게실 CCTV',
        detail: '오세린은 11시 40분부터 12시 20분까지 4층 휴게실에서 동료들과 보드게임을 하는 모습이 찍혔습니다.',
      },
    ],
    suspects: [
      {
        id: 'u1',
        name: '최은지',
        role: '연구원',
        alibi: '11시 50분에 퇴근해 지하철을 탔고, 12시 10분에 집에 도착했습니다.',
        contradictionHint: '출입 기록의 퇴실 시각과 비교해 보세요.',
      },
      {
        id: 'u2',
        name: '한지훈',
        role: '시스템 엔지니어',
        alibi: '정전 때문에 모니터가 꺼져서 12시 02분에 연구실을 나와 아무 작업도 못 했습니다.',
        contradictionHint: '정전이 시작된 시각과, 모니터가 꺼졌다는 시각을 비교해 보세요.',
      },
      {
        id: 'u3',
        name: '오세린',
        role: '인턴',
        alibi: '11시 40분부터 12시 20분까지 4층 휴게실에서 동료와 보드게임을 했습니다.',
        contradictionHint: '휴게실 CCTV와 출입 기록을 확인해 보세요.',
      },
    ],
    culpritId: 'u2',
    explanation:
      '한지훈은 정전 때문에 12시 02분에 나왔다고 했지만 정전은 12시 05분에 시작되었습니다. 2분이나 먼저 정전 탓을 할 수는 없습니다. 게다가 그의 퇴실 기록은 없고 12시 04분에 내린 커피가 책상에 남아 있으며, UPS 덕분에 워크스테이션은 정전 중에도 계속 작동했습니다.',
  },
];
