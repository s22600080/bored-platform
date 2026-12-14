/**
 * 쓸데없는 계산기의 계산 로직.
 * 모두 "평균을 가정한 어림값"이다. 가정은 화면에도 그대로 보여 준다.
 */

export const ASSUMPTIONS = {
  /** 분당 눈 깜빡임 횟수 */
  blinksPerMinute: 15,
  /** 하루 중 깨어 있는 시간(시간) */
  awakeHours: 16,
  /** 한 번 깜빡일 때 눈이 감겨 있는 시간(초) */
  blinkSeconds: 0.15,
  /** 분당 심장 박동 */
  beatsPerMinute: 70,
  /** 분당 호흡 */
  breathsPerMinute: 16,
  /** 하루 수면 시간(시간) */
  sleepHours: 8,
} as const;

export const MIN_YEAR = 1900;

export type ParseResult =
  | { ok: true; year: number; month: number; day: number }
  | { ok: false; message: string };

/** 'YYYY-MM-DD' 문자열을 검사한다. 존재하지 않는 날짜(2월 30일 등)는 거부한다. */
export function parseBirthDate(value: string): ParseResult {
  const text = value.trim();
  if (!text) return { ok: false, message: '생일을 입력해 주세요.' };
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!m) return { ok: false, message: '날짜 형식이 맞지 않아요. 달력에서 골라 주세요.' };
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return { ok: false, message: '존재하지 않는 날짜예요.' };
  }
  if (year < MIN_YEAR) {
    return { ok: false, message: `${MIN_YEAR}년 이후 날짜만 계산할 수 있어요.` };
  }
  return { ok: true, year, month, day };
}

/**
 * 생일부터 오늘까지 지난 날 수. 시간대와 서머타임의 영향을 받지 않도록
 * 날짜 부분만 UTC로 바꿔 센다. 오늘보다 미래면 null.
 */
export function daysLived(
  birth: { year: number; month: number; day: number },
  today: Date
): number | null {
  const b = Date.UTC(birth.year, birth.month - 1, birth.day);
  const t = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  if (b > t) return null;
  return Math.round((t - b) / 86_400_000);
}

export interface UselessStats {
  days: number;
  blinks: number;
  blinkClosedSeconds: number;
  heartbeats: number;
  breaths: number;
  sleepHours: number;
}

export function computeStats(days: number): UselessStats {
  const a = ASSUMPTIONS;
  const blinksPerDay = a.blinksPerMinute * 60 * a.awakeHours;
  const blinks = days * blinksPerDay;
  return {
    days,
    blinks,
    blinkClosedSeconds: blinks * a.blinkSeconds,
    heartbeats: days * a.beatsPerMinute * 60 * 24,
    breaths: days * a.breathsPerMinute * 60 * 24,
    sleepHours: days * a.sleepHours,
  };
}

/** 큰 수를 읽기 쉽게: 1만 미만은 그대로, 그 이상은 만·억 단위로 어림한다. */
export function formatCount(n: number): string {
  const v = Math.round(n);
  if (v < 10_000) return v.toLocaleString('ko-KR');
  if (v < 100_000_000) return `약 ${Math.round(v / 10_000).toLocaleString('ko-KR')}만`;
  const eok = v / 100_000_000;
  return `약 ${eok.toFixed(1).replace(/\.0$/, '')}억`;
}

/** 초를 일·시간·분 중 알맞은 단위로 */
export function formatDuration(seconds: number): string {
  const s = Math.round(seconds);
  if (s < 60) return `${s}초`;
  if (s < 3600) return `약 ${Math.round(s / 60)}분`;
  if (s < 86_400) return `약 ${(s / 3600).toFixed(1).replace(/\.0$/, '')}시간`;
  const days = Math.floor(s / 86_400);
  const hours = Math.round((s - days * 86_400) / 3600);
  return hours > 0 ? `약 ${days}일 ${hours}시간` : `약 ${days}일`;
}

/** 이 화면을 연 뒤 지금까지 눈을 깜빡였을 횟수(어림) */
export function blinksSince(seconds: number): number {
  return Math.floor((seconds * ASSUMPTIONS.blinksPerMinute) / 60);
}
