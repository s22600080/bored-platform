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
      '오후 9시 40분, 창문이 안쪽에서 잠긴 2층 서재에서 한정판 만년필이 사라졌습니다. 현관 앞 눈밭에는 오후 8시 이후 새 발자국이 없습니다.',
    clues: [
      {
        id: 'c1',
        label: '단서 1 · 벽난로 재',
        detail: '오후 9시 15분경 장작을 더 넣었으나, 9시 35분에는 이미 불씨가 거의 사그라든 상태였습니다.',
      },
      {
        id: 'c2',
        label: '단서 2 · 서재 탁자',
        detail: '만년필 케이스 옆에 녹다 만 아이스크림 그릇이 놓여 있고, 주변에 물기가 번져 있었습니다.',
      },
      {
        id: 'c3',
        label: '단서 3 · 창문 잠금장치',
        detail: '외부에서 열 수 없는 크레센트 잠금장치가 걸려 있었지만, 틈새로 차가운 외풍이 들어오고 있었습니다.',
      },
      {
        id: 'c4',
        label: '단서 4 · 정원 CCTV',
        detail: '오후 8시 10분 이후 정원 출입문은 열리지 않았고, 2층 외벽 배수관 근처 눈만 뭉개져 있었습니다.',
      },
    ],
    suspects: [
      {
        id: 's1',
        name: '강도현',
        role: '집사',
        alibi: '오후 8시부터 10시까지 1층 주방에서 차를 끓이며 혼자 있었습니다.',
        contradictionHint: '1층 동선과 2층 서재의 직접적 모순은 약합니다.',
      },
      {
        id: 's2',
        name: '윤서하',
        role: '조카',
        alibi: '오후 9시 30분부터 서재 옆 복도에서 책을 읽었고, 서재 문은 계속 닫혀 있었습니다.',
        contradictionHint: '서재 창문 외풍 및 배수관 흔적과 연결해 보세요.',
      },
      {
        id: 's3',
        name: '박민재',
        role: '수집가',
        alibi: '오후 9시 10분에 서재를 나간 뒤 한 번도 들어가지 않았으며, 창문은 9시 20분에 닫았습니다.',
        contradictionHint: '9시 20분에 창문을 닫았다면 아이스크림과 외풍의 시점이 어긋납니다.',
      },
    ],
    culpritId: 's3',
    explanation:
      '박민재는 9시 20분에 창문을 닫았다고 했지만, 아이스크림이 녹은 흔적과 외풍·배수관 흔적을 보면 창문을 열어둔 채 드나들거나 범행 후 안쪽에서 잠그고 빠져나간 정황이 맞물립니다.',
  },
  {
    id: 'case-02-midnight-server',
    title: '정전된 연구실의 로그 삭제',
    timeLimitSec: 60,
    summary:
      '자정 12시 05분, 건물 전체가 3분간 정전된 직후 핵심 실험 데이터가 삭제되었습니다. 출입 카드는 등록된 3명만 사용할 수 있습니다.',
    clues: [
      {
        id: 'm1',
        label: '단서 1 · UPS 배터리',
        detail: '연구실 워크스테이션에는 15분간 버티는 무정전 전원장치(UPS)가 연결되어 있었습니다.',
      },
      {
        id: 'm2',
        label: '단서 2 · 출입 기록',
        detail: '정전 2분 전인 12시 03분에 연구실 문이 열렸고, 이후 다시 열린 기록은 없습니다.',
      },
      {
        id: 'm3',
        label: '단서 3 · 커피 머신',
        detail: '12시 04분에 추출된 따뜻한 에스프레소 잔이 연구실 책상 위에 남아 있었습니다.',
      },
      {
        id: 'm4',
        label: '단서 4 · 복도 조명',
        detail: '정전 중 비상등이 켜졌으나 연구실 유리창 블라인드는 내린 상태였습니다.',
      },
    ],
    suspects: [
      {
        id: 'u1',
        name: '최은지',
        role: '연구원',
        alibi: '11시 50분에 퇴근해 지하철을 탔고, 12시 10분에 집에 도착했습니다.',
        contradictionHint: '퇴근 시간과 현장 단서의 직접적 충돌은 적습니다.',
      },
      {
        id: 'u2',
        name: '한지훈',
        role: '시스템 엔지니어',
        alibi: '정전 때문에 모니터가 꺼져서 12시 02분에 연구실을 나와 아무 작업도 못 했습니다.',
        contradictionHint: 'UPS 작동 여부와 12시 04분 커피 추출 단서를 비교해 보세요.',
      },
      {
        id: 'u3',
        name: '오세린',
        role: '인턴',
        alibi: '11시 40분부터 12시 20분까지 4층 휴게실에서 동료와 보드게임을 했습니다.',
        contradictionHint: '목격자 진술이 있는 시간대입니다.',
      },
    ],
    culpritId: 'u2',
    explanation:
      '연구실 워크스테이션에는 UPS가 연결되어 있어 정전 중에도 작동할 수 있었고, 12시 04분 커피 잔까지 남아 있어 한지훈이 정전 직후에도 안에 머물며 작업을 이어갔음을 보여줍니다.',
  },
];
