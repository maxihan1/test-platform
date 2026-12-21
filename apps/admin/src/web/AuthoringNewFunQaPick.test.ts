// @vitest-environment jsdom
// [Fun QA] › [측정] 예상 소요 시간 계산(예상분)과 시간 글(분글)을 본다
import { describe, expect, it } from 'vitest';

import { 분글, 예상분 } from './AuthoringNewFunQaPick.js';

const t = (키: string, 값: Record<string, string | number> = {}) => 키.replace(/\{(.+?)\}/g, (_, k: string) => String(값[k]));

describe('예상분', () => {
  it('맵 10곳 × 1P~4P 플레이 없음은 엔진 설계 + 탐색만 하는 시뮬레이션이다. 프로세스 4개가 맵을 세 번에 나눠 실행한다', () => {
    expect(예상분(10, [1, 2, 3, 4])).toBeCloseTo(40 + 3 * 43.66, 5);
  });

  it('플레이를 켜면 몬테카를로를 포함한 시뮬레이션에 규칙 확인과 실제 플레이를 더한다', () => {
    expect(예상분(10, [1, 2, 3, 4], true)).toBeCloseTo(40 + 3 * 141.9 + 55 + 172, 5);
  });

  it('맵이 동시 실행 수보다 적어도 시뮬레이션은 맵 하나를 실행하는 시간이고, 넘으면 한 번씩 더 실행한다', () => {
    expect(예상분(1, [1, 2, 3, 4], true)).toBeCloseTo(40 + 141.9 + 5.5 + 4 * 4.3, 5);
    expect(예상분(4, [1, 2, 3, 4])).toBeCloseTo(40 + 43.66, 5);
    expect(예상분(5, [1, 2, 3, 4])).toBeCloseTo(40 + 2 * 43.66, 5);
  });

  it('맵 하나 · 1P 만이면 상한에 걸리지 않고 그대로 더한다', () => {
    expect(예상분(1, [1])).toBeCloseTo(40 + 1.35, 5);
    expect(예상분(1, [1], true)).toBeCloseTo(40 + 4.4 + 5.5 + 4.3, 5);
  });

  it('맵 20곳 × 1P~4P 플레이는 규칙 확인 60분 · 실제 플레이 240분 상한에 걸린다', () => {
    expect(예상분(20, [1, 2, 3, 4], true)).toBeCloseTo(40 + 5 * 141.9 + 60 + 240, 5);
  });

  it('5P 이상은 마지막 값을 쓴다', () => {
    expect(예상분(1, [5])).toBe(예상분(1, [4]));
    expect(예상분(1, [5], true)).toBe(예상분(1, [4], true));
  });
});

describe('분글', () => {
  it('692.7분을 약 11시간 33분으로 낸다', () => {
    expect(분글(692.7, t)).toBe('약 11시간 33분');
  });
});
