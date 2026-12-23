/** 카테고리별 색 이름 (globals.css의 [data-cat] 값과 같다) */
export type CategoryColor = 'lemon' | 'violet' | 'cyan' | 'pink' | 'mint' | 'orange' | 'red';

const MAP: Record<string, CategoryColor> = {
  '원페이지 엉뚱 장난감': 'lemon',
  '심리·추리·퀴즈': 'violet',
  '탐험·시뮬레이션': 'cyan',
  '캐주얼 미니게임': 'pink',
  '창작·소셜·수집': 'mint',
  '봇 대결·카드': 'red',
  '확장 콘텐츠': 'orange',
};

export function categoryColor(category: string): CategoryColor {
  return MAP[category] ?? 'lemon';
}
