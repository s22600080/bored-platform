import React from 'react';
import type { CategoryType } from '@/data/contents';

const SHORT_NAMES: Record<CategoryType, string> = {
  '원페이지 엉뚱 장난감': '엉뚱 장난감',
  '심리·추리·퀴즈': '추리·퀴즈',
  '탐험·시뮬레이션': '탐험·시뮬',
  '캐주얼 미니게임': '미니게임',
  '창작·소셜·수집': '창작·수집',
  '봇 대결·카드': '봇 대결·카드',
  '확장 콘텐츠': '확장',
};

export function shortCategory(category: string): string {
  return SHORT_NAMES[category as CategoryType] ?? category;
}

const strokeProps = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.9,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

export function CategoryIcon({
  category,
  className = 'h-4 w-4',
}: {
  category: string;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      {category === '원페이지 엉뚱 장난감' && (
        <>
          <path d="M12 3v3M5.6 5.6l2.1 2.1M18.4 5.6l-2.1 2.1" {...strokeProps} />
          <circle cx="12" cy="14" r="6" {...strokeProps} />
          <circle cx="10" cy="13" r="1" fill="currentColor" />
          <circle cx="14" cy="13" r="1" fill="currentColor" />
        </>
      )}
      {category === '심리·추리·퀴즈' && (
        <>
          <circle cx="11" cy="11" r="7" {...strokeProps} />
          <path d="m20 20-3.8-3.8M9.5 9.5a2 2 0 0 1 3.6 1.2c0 1.3-1.6 1.6-1.6 2.8" {...strokeProps} />
          <circle cx="11.5" cy="15.7" r="0.8" fill="currentColor" />
        </>
      )}
      {category === '탐험·시뮬레이션' && (
        <>
          <circle cx="12" cy="12" r="9" {...strokeProps} />
          <path d="m16.2 7.8-2.4 6-6 2.4 2.4-6z" {...strokeProps} />
        </>
      )}
      {category === '캐주얼 미니게임' && (
        <>
          <rect x="3" y="7" width="18" height="11" rx="5" {...strokeProps} />
          <path d="M7.5 12.5h4M9.5 10.5v4" {...strokeProps} />
          <circle cx="15.5" cy="11.5" r="1" fill="currentColor" />
          <circle cx="17.5" cy="13.5" r="1" fill="currentColor" />
        </>
      )}
      {category === '창작·소셜·수집' && (
        <>
          <path d="m12 3 2.5 5.4L20 9.3l-4 4 1 5.7-5-2.8-5 2.8 1-5.7-4-4 5.5-.9z" {...strokeProps} />
        </>
      )}
      {category === '봇 대결·카드' && (
        <>
          <rect x="5" y="3" width="11" height="15" rx="2" {...strokeProps} />
          <path d="M9 21h9a2 2 0 0 0 2-2V8" {...strokeProps} />
          <path d="M10.5 8.5 12.5 10.5 10.5 12.5 8.5 10.5z" fill="currentColor" />
        </>
      )}
      {category === '확장 콘텐츠' && (
        <>
          <path d="M12 3 4 7.5 12 12l8-4.5z" {...strokeProps} />
          <path d="m4 12 8 4.5 8-4.5M4 16.5 12 21l8-4.5" {...strokeProps} />
        </>
      )}
    </svg>
  );
}
