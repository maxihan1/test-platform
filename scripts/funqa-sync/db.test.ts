// fun QA 시뮬 DB 쓰기 순수 함수 — 해시 · 회차 INSERT 글 · 실제 기록 장면
import { describe, expect, it } from 'vitest';
import { 해시, 회차넣기글 } from './db.js';
import { 실제기록값 } from './import-db.js';

describe('해시', () => {
  it('키 순서만 다르면 같고 값이 다르면 다르다', () => {
    expect(해시({ 정책: [{ a: 1, b: [2, 3] }], 작전: 'x' })).toBe(해시({ 작전: 'x', 정책: [{ b: [2, 3], a: 1 }] }));
    expect(해시({ 정책: [1, 2] })).not.toBe(해시({ 정책: [2, 1] }));
  });
});

describe('회차넣기글', () => {
  it('줄마다 매개변수 12칸을 이어 번호를 붙이고 종류는 montecarlo 다', () => {
    const 줄 = { mapModelId: 3, planId: 4, team: ['루미', '보보'], hand: { 행동초: 2.6, 걷기속도: 3.3 }, seed: 99, win: false, lostWave: '2웨이브', lostAt: 150, waveHp: [50, 0] };
    const q = 회차넣기글(1, 2, [줄, { ...줄, seed: 100, win: true, lostWave: null, lostAt: null }]);
    expect(q.text).toContain('VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12), ($13,');
    expect(q.text.endsWith('$24)')).toBe(true);
    expect(q.values).toHaveLength(24);
    expect(q.values.slice(0, 12)).toEqual([1, 2, 3, 4, 'montecarlo', ['루미', '보보'], '{"행동초":2.6,"걷기속도":3.3}', 99, false, '2웨이브', 150, [50, 0]]);
    expect(q.values.slice(20, 23)).toEqual([true, null, null]);
  });
});

describe('실제기록값', () => {
  it('장면은 기록의 맵 · 손 표본 장면 · 없으면 NULL 차례이고 시작은 밀리초 시각이다', () => {
    const 표본 = new Map([['real-out-1.json', 'BossRoom3_2']]);
    expect(실제기록값('/a/fast/real-out-1.json', 'play', { 맵: { 장면: 'BossRoom3' }, 시작: 0 }, 표본)).toMatchObject({ file: 'real-out-1.json', scene: 'BossRoom3', startedAt: new Date(0) });
    expect(실제기록값('/a/fast/real-out-1.json', 'play', {}, 표본)).toMatchObject({ scene: 'BossRoom3_2', startedAt: null });
    expect(실제기록값('/a/fast/melee-out4.json', 'measure', { 결과: 1 }, 표본)).toMatchObject({ kind: 'measure', scene: null });
  });
});
