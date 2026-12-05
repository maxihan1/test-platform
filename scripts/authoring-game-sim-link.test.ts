// 시뮬 입력 값연결 — 출처에서 숫자를 읽어 채움 · 개수 비교 · 틀린 출처 · 연결 안 한 칸 · 계산기에 이어 붙인 모습
import { describe, expect, it } from 'vitest';

import { 입력읽기 } from '@platform/kit/gameplay';
import { 시뮬 } from './authoring-game-calc.js';
import { 값연결하기, 연결안한칸 } from './authoring-game-sim-link.js';
import { type 근거판단 } from './authoring-game-sim-sources.js';
import { 입력, 자료 } from './authoring-learn-sim-fake.js';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const 판단: 근거판단 = {
  값파일값: (x) => (x === 'Tower' ? { 'Stats.Interval': 2, 'Stats.Damage': 5, Lv: [{ Range: 3 }, { Range: 4 }], Name: '탑' } : undefined),
  판있나: () => false,
  빌드값: (x) => (x === 'WaveSpawner' ? { LaneCount: 3, Enemies: { Demon: { HP: 40 } }, Waves: [{ Spawns: [{ Count: 6 }, { Count: 9 }] }] } : undefined),
  줄있나: () => false,
};
const 본 = (): Record<string, unknown> => ({
  길: { 가: [[0, 0]], 나: [[1, 1]] },
  적종류: [{ 이름: '슬라임', 체력: 1 }, { 이름: '악마', 체력: 4 }],
  웨이브: [{ 출현: [{ 수: 1 }, { 수: 1 }] }],
  설치물종류: [{ 이름: '탑', 레벨: [{ 간격: 0, 사거리: 0 }] }],
});

describe('값연결하기', () => {
  it('값연결이 없으면 입력을 그대로 돌려준다', () => {
    const x = 본();
    expect(값연결하기(x, 판단)).toEqual({ 입력: x, 채움: [], 다름: [] });
  });

  it('값 파일(점이 든 키 · 배열 번호)과 빌드 데이터(이름으로 고른 원소 · 번호)에서 읽어 채우고 근거들에 출처 앞부분을 넣는다', () => {
    const r = 값연결하기({ ...본(), 근거들: { 적종류: '값파일:Tower' }, 값연결: { '설치물종류.탑.레벨.0.간격': '값파일:Tower#Stats.Interval', '설치물종류.탑.레벨.0.사거리': '값파일:Tower#Lv.1.Range', '적종류.악마.체력': '빌드 데이터:WaveSpawner#Enemies.Demon.HP', '웨이브.0.출현.1.수': '빌드 데이터:WaveSpawner#Waves.0.Spawns.1.Count' } }, 판단);
    expect(r).toMatchObject({ 채움: ['설치물종류.탑.레벨.0.간격', '설치물종류.탑.레벨.0.사거리', '적종류.악마.체력', '웨이브.0.출현.1.수'], 다름: ['설치물종류.탑.레벨.0.간격 AI 0 → 데이터 2', '설치물종류.탑.레벨.0.사거리 AI 0 → 데이터 4', '적종류.악마.체력 AI 4 → 데이터 40', '웨이브.0.출현.1.수 AI 1 → 데이터 9'] });
    const 입 = (r as { 입력: Record<string, unknown> }).입력;
    expect(입).toMatchObject({ 설치물종류: [{ 레벨: [{ 간격: 2, 사거리: 4 }] }], 적종류: [{ 체력: 1 }, { 체력: 40 }], 웨이브: [{ 출현: [{ 수: 1 }, { 수: 9 }] }], 근거들: { 적종류: '값파일:Tower', '적종류.악마.체력': '빌드 데이터:WaveSpawner', '설치물종류.탑.레벨.0.간격': '값파일:Tower' } });
  });

  it('원래 입력은 바꾸지 않는다 · 같은 값이면 다름에 안 넣는다', () => {
    const x = { ...본(), 적종류: [{ 이름: '슬라임', 체력: 1 }], 값연결: { '적종류.슬라임.체력': '빌드 데이터:WaveSpawner#LaneCount' } };
    const r = 값연결하기(x, 판단) as unknown as { 입력: { 적종류: { 체력: number }[] }; 다름: string[] };
    expect(r.입력.적종류[0]!.체력).toBe(3);
    expect(r.다름).toEqual(['적종류.슬라임.체력 AI 1 → 데이터 3']);
    expect(x.적종류[0]!.체력).toBe(1);
    expect(값연결하기({ ...본(), 적종류: [{ 이름: '슬라임', 체력: 3 }], 값연결: { '적종류.슬라임.체력': '빌드 데이터:WaveSpawner#LaneCount' } }, 판단)).toMatchObject({ 채움: ['적종류.슬라임.체력'], 다름: [] });
  });

  it('.@수 는 채우지 않고 개수가 데이터와 다르면 거절한다', () => {
    expect(값연결하기({ ...본(), 값연결: { '길.@수': '빌드 데이터:WaveSpawner#LaneCount' } }, 판단)).toEqual({ 틀림: '길 개수 2 · 데이터 3(빌드 데이터:WaveSpawner#LaneCount) — 입력의 길 을 데이터와 같은 개수로 맞춘다' });
    expect(값연결하기({ ...본(), 값연결: { '적종류.@수': '빌드 데이터:WaveSpawner#Waves.0.Spawns.0.Count' } }, 판단)).toMatchObject({ 틀림: expect.stringContaining('적종류 개수 2 · 데이터 6') });
    expect(값연결하기({ ...본(), 길: { 가: [], 나: [], 다: [] }, 값연결: { '길.@수': '빌드 데이터:WaveSpawner#LaneCount' } }, 판단)).toMatchObject({ 채움: [], 다름: [] });
    expect(값연결하기({ ...본(), 값연결: { '없는.@수': '빌드 데이터:WaveSpawner#LaneCount' } }, 판단)).toMatchObject({ 틀림: expect.stringContaining('없는 를 못 찾았') });
  });

  it('출처 · 입력 경로가 틀리면 무엇이 왜 틀렸는지 알린다', () => {
    const 틀림 = (연결: Record<string, string>): string => (값연결하기({ ...본(), 값연결: 연결 }, 판단) as { 틀림: string }).틀림;
    expect(틀림({ '적종류.악마.체력': '빌드 데이터:WaveSpawner' })).toContain('# 가 없다');
    expect(틀림({ '적종류.악마.체력': '판:기록#a' })).toContain('값파일: 이나 빌드 데이터: 로 시작');
    expect(틀림({ '적종류.악마.체력': '값파일:Ghost#a' })).toContain('값 파일이 없다');
    expect(틀림({ '적종류.악마.체력': '빌드 데이터:Ghost#a' })).toContain('빌드 데이터 타입이 없다');
    expect(틀림({ '적종류.악마.체력': '값파일:Tower#Name' })).toContain('숫자가 아니다');
    expect(틀림({ '적종류.악마.체력': '값파일:Tower#Nope' })).toContain('숫자가 아니다');
    expect(틀림({ '적종류.귀신.체력': '값파일:Tower#Stats.Damage' })).toContain('입력에서 그 칸을 못 찾았다');
    expect(틀림({ '적종류.악마.속도': '값파일:Tower#Stats.Damage' })).toContain('입력에서 그 칸을 못 찾았다');
    expect(틀림({ '웨이브.3.수': '값파일:Tower#Stats.Damage' })).toContain('못 찾았다');
    expect(값연결하기({ ...본(), 값연결: { 'a': 3 } as never }, 판단)).toMatchObject({ 틀림: expect.stringContaining('값연결 은') });
  });

  it('자료 폴더 밖 입력(판단 없음)이면 값연결을 거절한다', () => {
    expect(값연결하기({ ...본(), 값연결: { '적종류.악마.체력': '값파일:Tower#Stats.Damage' } }, undefined)).toMatchObject({ 틀림: expect.stringContaining('game-calc/ 안 입력에서만') });
  });
});

describe('연결안한칸', () => {
  it('값 파일 · 빌드 데이터 근거인데 값연결로 안 채운 칸만 낸다 — 판 · 지도 줄 근거와 맞추기 칸은 뺀다', () => {
    const 근거들 = { 설치물종류: '값파일:Tower', 적종류: '빌드 데이터:TowerData', 웨이브: '값파일:Tower', '웨이브.1.쉬는초': 'rule:쉬는' };
    const m = 입력읽기(입력({ 근거들 }));
    if ('틀림' in m) throw new Error(m.틀림);
    expect(연결안한칸(m, { 근거들 }, ['설치물종류.탑.레벨.0.간격', '적종류.슬라임.체력'])).toEqual(['설치물종류.탑.레벨.0.공격력', '설치물종류.탑.레벨.0.사거리', '적종류.슬라임.속도', '적종류.슬라임.닿으면피해', '웨이브.0.쉬는초', '웨이브.2.쉬는초']);
    expect(연결안한칸(m, { 근거들, 맞추기: { 웨이브: { 배율: [0.5, 2] } } }, [])).not.toContain('웨이브.0.쉬는초');
  });
});

describe('계산기에 이은 값연결', () => {
  const 쓰기 = (x: Record<string, unknown>) => {
    const 경로 = join(자료, 'game-calc', '연결.json');
    const 글 = JSON.stringify(x);
    writeFileSync(경로, 글);
    return 시뮬(x, { 경로, 글 });
  };

  it('AI 가 틀리게 옮긴 숫자를 값 파일 값으로 바꿔 계산하고 줄글 · 학습검사에 남긴다 — 값연결 없이는 근거 검사가 거절한다', () => {
    const 틀린 = 입력({ 설치물종류: [{ 이름: '탑', 레벨: [{ 값: 0, 사거리: 3, 공격력: 5, 간격: 4 }] }] });
    expect(쓰기(틀린)).toMatchObject({ 틀림: expect.stringContaining('그 값 파일에 4 이 없다') });
    const r = 쓰기({ ...틀린, 값연결: { '설치물종류.탑.레벨.0.간격': '값파일:Tower#Stats.Interval' } });
    expect(r).not.toHaveProperty('틀림');
    const 결과 = r as { 줄글: string[]; 결과: Record<string, unknown> };
    expect(결과.줄글).toContain('값 자동 채움 1칸');
    expect(결과.줄글.join('\n')).toContain('AI 가 적은 숫자와 데이터가 다른 칸 1(설치물종류.탑.레벨.0.간격 AI 4 → 데이터 2)');
    expect(결과.결과.학습검사).toMatchObject({ 연결다름: ['설치물종류.탑.레벨.0.간격 AI 4 → 데이터 2'], 규칙빠짐: [], 작전표어긋남: null });
    expect((결과.결과.학습검사 as { 연결안함: string[] }).연결안함).toEqual(expect.arrayContaining(['적종류.슬라임.체력']));
  });

  it('입력에 학습검사 필드가 없어도 결과에 학습검사가 실린다 · 자료 폴더 밖 입력은 연결안함 · 규칙빠짐이 빈 배열이다', () => {
    mkdirSync(join(자료, 'game-calc'), { recursive: true });
    expect(쓰기(입력())).toMatchObject({ 결과: { 학습검사: { 연결안함: expect.any(Array), 연결다름: [], 규칙빠짐: [], 작전표어긋남: null } } });
    expect(시뮬(입력())).toMatchObject({ 결과: { 학습검사: { 연결안함: [], 연결다름: [], 규칙빠짐: [], 작전표어긋남: null } } });
  });
});
