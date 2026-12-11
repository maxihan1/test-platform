// build-stages 순수 함수 — 출현 다시 매기기 · 심을 자리 후보 · 빌드 타입 이름 짝
import { describe, expect, it } from 'vitest';
import { 자리후보만들기, 출현다시매기기, 타입이름 } from './build-stages.js';

describe('출현다시매기기', () => {
  it('길마다 출현 목록 차례대로 1.52초 간격으로 잇고 보스는 81.5초다', () => {
    const r = 출현다시매기기([
      { 길: '왼', 수: 20, 간격: 3, 종류: '유령', 처음초: 1 },
      { 길: '오른', 수: 20, 간격: 3, 종류: '유령', 처음초: 1 },
      { 길: '왼', 수: 5, 간격: 1, 종류: '악마', 처음초: 1 },
      { 길: '왼', 수: 1, 간격: 0, 종류: '보스', 처음초: 1.5 },
    ]);
    expect(r.map((o) => [o.처음초, o.간격])).toEqual([[1.5, 1.52], [1.5, 1.52], [31.9, 1.52], [81.5, 0]]);
  });
});

describe('자리후보만들기', () => {
  it('걸을 수 있는 짝수 칸 가운데 길에서 1.2~6 이고 세계수 둘레 밖인 칸만 낸다', () => {
    const 칸 = '1'.repeat(20 * 20);
    const r = 자리후보만들기({ 최소i: 0, 최소j: 0, 너비: 20, 높이: 20, 칸 }, { 길: [[0, 10], [19, 10]] }, [18, 18], 2.3);
    expect(r.every(([x, y]) => (x - 0.5) % 2 === 0 && (y - 0.5) % 2 === 0)).toBe(true);
    expect(r.every(([, y]) => Math.abs(y - 10) >= 1.2 && Math.abs(y - 10) <= 6)).toBe(true);
    expect(r.some(([x, y]) => Math.hypot(x - 18, y - 18) < 2.3)).toBe(false);
    expect(r).toContainEqual([4.5, 12.5]);
  });
  it('막힌 칸은 후보가 아니다', () => {
    const 칸 = '2'.repeat(20 * 20);
    expect(자리후보만들기({ 최소i: 0, 최소j: 0, 너비: 20, 높이: 20, 칸 }, { 길: [[0, 10], [19, 10]] }, [18, 18], 2.3)).toEqual([]);
  });
});

describe('타입이름', () => {
  const 타입들 = { B3_2_MonsterGhostData_Wave1: {}, B1_RabbitBossMonsterTypeData: {}, B2_CobraBossMonsterTypeData: {}, B2_2_RabbitBossMonsterTypeData: {}, B4_TempMiddleBossMonsterTypeData: {}, B4_TempMiddleBossMonsterTypeData_6: {} };
  it('일반 적 · 이름 있는 보스 · 이름 없는 보스 · 중간보스 웨이브를 짝짓는다', () => {
    expect(타입이름('값파일:B3_2_MonsterGhost_Wave1', 'B3_2_', 타입들)).toBe('B3_2_MonsterGhostData_Wave1');
    expect(타입이름('값파일:B1_RabbitBoss', 'B1_', 타입들)).toBe('B1_RabbitBossMonsterTypeData');
    expect(타입이름('값파일:B2_Boss', 'B2_', 타입들)).toBe('B2_CobraBossMonsterTypeData');
    expect(타입이름('값파일:B4_MiddleBoss_Wave6', 'B4_', 타입들)).toBe('B4_TempMiddleBossMonsterTypeData_6');
    expect(타입이름('값파일:B4_MiddleBoss_Wave3', 'B4_', 타입들)).toBe('B4_TempMiddleBossMonsterTypeData');
  });
  it('없으면 null', () => {
    expect(타입이름('값파일:B1_MonsterGhostBig_Wave4', 'B1_', 타입들)).toBeNull();
    expect(타입이름(undefined, 'B1_', 타입들)).toBeNull();
  });
});
