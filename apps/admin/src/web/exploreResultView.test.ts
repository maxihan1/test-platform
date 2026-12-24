import { describe, expect, it } from 'vitest';

import { 의심 } from './explore.fixture.js';
import { 다음미판정, 맵묶기, 보관지났나, 핀자리, type 결과맵 } from './exploreResultView.js';

const 맵 = (가로: number, 세로: number, cells: string): 결과맵 => ({ origin: [10, 20], size: [가로, 세로], cell: 1, cells });

describe('탐색 결과의 계산 (도메인/탐색적테스트 §8.22)', () => {
  it('이어진 칸을 묶고, 세로 좌표가 큰 줄을 위에 그리고, 닿지 못한 칸을 걷지 못한 칸과 같이 센다', () => {
    const m = 맵묶기(맵(3, 2, '110342'));
    expect(m[1]).toEqual({ d: 'M0 1h2v1h-2z', 수: 2 });
    expect(m[3]).toEqual({ d: 'M0 0h2v1h-2z', 수: 2 });
    expect(m[2]).toEqual({ d: 'M2 0h1v1h-1z', 수: 1 });
    expect(m[0].수).toBe(1);
    expect(m.닿지못함).toBe(1);
  });

  it('핀은 게임 좌표에서 맵의 자리를 찾고, 맵 밖이면 가장자리에 둔다', () => {
    const m = 맵(30, 20, '1'.repeat(600));
    expect(핀자리(m, [12.5, 21])).toEqual([2.5, 19]);
    expect(핀자리(m, [0, 90])).toEqual([0, 0]);
  });

  it('칸 90,000개를 1초 안에 묶는다', () => {
    const 바둑판 = Array.from({ length: 90_000 }, (_, i) => String(((i + Math.floor(i / 300)) % 2) * 2 + 1)).join('');
    const 앞 = performance.now();
    const m = 맵묶기(맵(300, 300, 바둑판));
    expect(performance.now() - 앞).toBeLessThan(1000);
    expect(m[1].수 + m[3].수).toBe(90_000);
  });

  it('다음 미판정은 뒤쪽이 먼저이고 없으면 앞쪽이다', () => {
    const 셋 = [의심(1, 1), 의심(2, 1, { verdict: 'ASK' }), 의심(3, 1)];
    expect(다음미판정(셋, 1)).toBe(3);
    expect(다음미판정(셋, 3)).toBe(1);
    expect(다음미판정([의심(1, 1)], 1)).toBeNull();
  });

  it('영상은 30일이 지나면 보관 기간이 지난 것이다', () => {
    const 지금 = Date.parse('2026-12-31T00:00:00Z');
    expect(보관지났나('2026-12-02T00:00:00Z', 지금)).toBe(false);
    expect(보관지났나('2026-11-30T00:00:00Z', 지금)).toBe(true);
  });
});
