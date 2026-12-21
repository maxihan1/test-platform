// @vitest-environment jsdom
// [Fun QA] › [측정] 예상 소요 시간 계산(예상분)과 시간 글(분글)을 본다
import { describe, expect, it } from 'vitest';

import { 분글, 예상분 } from './AuthoringNewFunQaPick.js';

const t = (키: string, 값: Record<string, string | number> = {}) => 키.replace(/\{(.+?)\}/g, (_, k: string) => String(값[k]));

describe('예상분', () => {
  it('맵 10곳 × 1P~4P 플레이 없음은 엔진 설계 + 시뮬레이션이다', () => {
    expect(예상분(10, [1, 2, 3, 4])).toBeCloseTo(475.75, 5);
  });

  it('플레이를 켜면 규칙 확인과 실제 플레이를 더한다', () => {
    expect(예상분(10, [1, 2, 3, 4], true)).toBeCloseTo(702.75, 5);
  });

  it('맵 하나 · 1P 만이면 상한에 걸리지 않고 그대로 더한다', () => {
    expect(예상분(1, [1])).toBeCloseTo(40 + 5.4 / 4, 5);
    expect(예상분(1, [1], true)).toBeCloseTo(40 + 5.4 / 4 + 5.5 + 4.3, 5);
  });

  it('맵 20곳 × 1P~4P 플레이는 규칙 확인 60분 · 실제 플레이 240분 상한에 걸린다', () => {
    expect(예상분(20, [1, 2, 3, 4], true)).toBeCloseTo(40 + 20 * 174.3 / 4 + 60 + 240, 5);
  });

  it('5P 이상은 마지막 값을 쓴다', () => {
    expect(예상분(1, [5])).toBe(예상분(1, [4]));
  });
});

describe('분글', () => {
  it('702.75분을 약 11시간 43분으로 낸다', () => {
    expect(분글(702.75, t)).toBe('약 11시간 43분');
  });
});
