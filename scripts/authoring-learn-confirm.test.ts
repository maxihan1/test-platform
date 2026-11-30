// 지도 확인 기준 — 정적 줄은 값 파일 한 번 · 동작 줄은 다른 계획 두 판 · 돌려준 값만으로는 못 줌 · 곳마다 판 기록 가르기 · 데이터끼리 비교 · 요구 맞대기 값 (작성.md §3.6 「지도 확인 기준」 · AIM-F6-01)
import { describe, expect, it } from 'vitest';

import type { 판기록 } from './authoring-learn-check.js';
import { 곳가르기, 대본기록들, 대봄검사, 대봄적은값, 대봄판수, 데이터만인가, 정적종류인가, 줄볼법 } from './authoring-learn-confirm.js';

const 계획판 = (n: number, 계획: string, 글: string): 판기록 => ({ 이름: `2026113000${n}000000-판`, 끝글: [{ 주소: 'WaveText', 경로: '/C/WaveText', 글 }], 값기록: { 계획, 볼값: [], 간격ms: 2000, 때: [], 어긋남: null, 화면다름: [] } });
const 값파일: 판기록 = { 이름: '값파일 Plant.json', 값파일: { 종류: 'Plant', 칸: { 'Type.Damage': 30, 'Type.Range': 2 } } };
const 늘 = (값: unknown, 곳?: string) => ({ 대봄: { 값: { 주소: 'WaveText' }, 기대: [{ 값 }], ...(곳 === undefined ? {} : { 곳 }) } });
const 동작 = { 종류: 'RULE' };
const 정적 = { 종류: 'DATA' };

describe('정적 줄과 동작 줄', () => {
  it('DATA · WORLD · 게임이 만든 종류는 정적이고 나머지 기본 종류는 동작이다', () => {
    expect(['DATA', 'WORLD', 'PLANT'].map(정적종류인가)).toEqual([true, true, true]);
    expect(['RULE', 'CALC', 'GOAL', 'STAGE'].map(정적종류인가)).toEqual([false, false, false, false]);
  });

  it('값 파일 한 번은 정적 줄에서만 둘이다 — 동작 줄은 한 번이라 「늘」을 못 채운다', () => {
    const 대봄 = { 대봄: { 값: { 값파일: 'Plant', 칸: 'Type.Damage' }, 기대: [{ 값: 30 }] } };
    expect(대봄판수(대봄, [값파일], 정적)).toBe(2);
    expect(대봄검사(대봄, [값파일], 동작)[0]).toContain('판 기록 둘이 있어야');
    expect(대봄검사({ 대봄: { 값파일: 'Plant' }, 'Type.Damage': 30 }, [값파일], 동작)[0]).toContain('값 파일 통째는 정적 줄');
    expect(대봄판수({ 대봄: { 값파일: 'Plant' }, 'Type.Damage': 30 }, [값파일], 정적)).toBe(2);
  });

  it('동작 줄의 「늘」은 다른 계획 두 판이어야 한다 — 같은 계획을 몇 번 다시 해도 한 번이고, 본 횟수는 다른 계획 수다', () => {
    const 같은계획 = [계획판(1, 'trial:가', '6/6'), 계획판(2, 'trial:가', '6/6'), 계획판(3, 'trial:가', '6/6')];
    expect(대봄검사(늘('6/6'), 같은계획, 동작)).toEqual([expect.stringContaining('지금 계획 1개') as string]);
    expect(대봄판수(늘('6/6'), 같은계획, 동작)).toBeNull();
    expect(대봄판수(늘('6/6'), 같은계획, 정적)).toBe(3);
    const 두계획 = [...같은계획, 계획판(4, 'trial:나', '6/6')];
    expect(대봄검사(늘('6/6'), 두계획, 동작)).toEqual([]);
    expect(대봄판수(늘('6/6'), 두계획, 동작)).toBe(2);
    // 랜덤 줄은 같은 조건을 되풀이한 판이 표본이다
    expect(대봄판수(늘('6/6'), 같은계획, { 종류: 'RULE', 랜덤: true })).toBe(3);
  });

  it('동작 줄의 조건 형태는 그대로 맞고 본 횟수는 본 조건값 수다', () => {
    const 조건 = { 대봄: { 값: { 주소: 'WaveText' }, 조건: { 주소: 'MapText' }, 기대: [{ 조건값: '첫 맵', 값: '6' }, { 조건값: '둘째 맵', 값: '8' }] } };
    const 판 = (n: number, 맵: string, 웨이브: string): 판기록 => ({ 이름: `2026113000${n}000000-판`, 끝글: [{ 주소: 'MapText', 경로: '/M', 글: 맵 }, { 주소: 'WaveText', 경로: '/W', 글: 웨이브 }] });
    const 들 = [판(1, '첫 맵', '6'), 판(2, '첫 맵', '6'), 판(3, '둘째 맵', '8')];
    expect(대봄검사(조건, 들, 동작)).toEqual([]);
    expect(대봄판수(조건, 들, 동작)).toBe(2);
  });

  it('돌려준 자리만 단 대봄은 확인을 못 준다 — 판 기록 자리를 같이 대면 된다', () => {
    const 판 = (n: number, 계획: string): 판기록 => ({ ...계획판(n, 계획, '6/6'), 값: { 웨이브: 6 } });
    const 들 = [판(1, 'trial:가'), 판(2, 'trial:나')];
    expect(대봄검사({ 대봄: { 값: { 돌려준: '웨이브' }, 기대: [{ 값: 6 }] } }, 들, 동작)[0]).toContain('돌려준 값만으로는');
    expect(대봄검사({ 대봄: { 셈: { 항: [{ 돌려준: '웨이브' }, { 돌려준: '웨이브' }], 합: { 돌려준: '웨이브' } } } }, 들, 동작)[0]).toContain('돌려준 값만으로는');
    expect(대봄검사({ 대봄: { 값: { 돌려준: '웨이브' }, 조건: { 주소: 'WaveText' }, 기대: [{ 조건값: '6/6', 값: 6 }, { 조건값: '5/6', 값: 5 }] } }, [...들, { ...판(3, 'trial:다'), 끝글: [{ 주소: 'WaveText', 경로: '/W', 글: '5/6' }], 값: { 웨이브: 5 } }], 동작)).toEqual([]);
  });
});

describe('곳마다 판 기록 가르기', () => {
  const 지도 = [
    { kind: 'TRIAL', key: 'trial:첫', learned: { data: { 곳: 'stage:첫 맵' } } },
    { kind: 'TRIAL', key: 'trial:첫2', learned: { data: { 곳: 'stage:첫 맵' } } },
    { kind: 'TRIAL', key: 'trial:둘', learned: { data: { 곳: 'stage:둘째 맵' } } },
    { kind: 'TRIAL', key: 'trial:둘2', learned: { data: { 곳: 'stage:둘째 맵' } } },
    { kind: 'STAGE', key: 'stage:둘째 맵', learned: { data: { 장면: 'Map2' } } },
  ];
  const 곳 = 곳가르기(지도);
  const 들 = [계획판(1, 'trial:첫', '6'), 계획판(2, 'trial:첫2', '6'), 계획판(3, 'trial:둘', '8'), 계획판(4, 'trial:둘2', '8')];

  it('맵마다 다른 값도 그 곳 판만 대 보면 「늘」로 확인된다 — 곳을 안 적으면 첫 맵 판에 걸린다', () => {
    expect(대봄검사(늘('8'), 들, { 종류: 'STAGE', 곳 })[0]).toContain('이다(적은 것 "8")');
    expect(대봄검사(늘('8', 'stage:둘째 맵'), 들, { 종류: 'STAGE', 곳 })).toEqual([]);
    expect(대봄판수(늘('8', 'stage:둘째 맵'), 들, { 종류: 'STAGE', 곳 })).toBe(2);
    expect(대봄검사(늘('8', 'stage:둘째 맵'), 들, { 종류: 'STAGE' })).toEqual(['대봄.곳 을 가를 지도가 없다']);
  });

  it('계획 없이 부른 판은 그 곳 장면을 불렀으면 그 곳 판이다', () => {
    const 맨판: 판기록 = { 이름: '20261130009000000-판', 장면들: ['Map2'], 끝글: [{ 주소: 'WaveText', 경로: '/W', 글: '8' }] };
    expect(곳(맨판, 'stage:둘째 맵')).toBe(true);
    expect(곳(맨판, 'stage:첫 맵')).toBe(false);
    expect(곳(들[0]!, 'stage:첫 맵')).toBe(true);
    // 배우기 계획은 data.곳 을 안 적어도 된다 — 그때도 장면으로 가른다
    const 곳없는계획: 판기록 = { ...계획판(6, 'trial:곳없음', '8'), 장면들: ['Map2'] };
    expect(곳(곳없는계획, 'stage:둘째 맵')).toBe(true);
    expect(곳({ ...곳없는계획, 장면들: ['Map1'] }, 'stage:둘째 맵')).toBe(false);
  });

  it('줄볼법은 종류 · 랜덤 꼴 · 곳을 싣는다', () => {
    expect(줄볼법({ kind: 'CALC', learned: { shape: 'RANGE' } }, 곳)).toEqual({ 종류: 'CALC', 랜덤: true, 곳 });
  });

  it('대본기록들은 확인이 대 본 판만 준다 — 치트 판 · 다른 곳 판은 빠지고 안 맞으면 null', () => {
    expect(대본기록들(늘('8', 'stage:둘째 맵'), [...들, { ...계획판(5, 'trial:둘', '8'), 치트: true }], { 종류: 'STAGE', 곳 })?.map((r) => r.이름)).toEqual([들[2]!.이름, 들[3]!.이름]);
    expect(대본기록들(늘('9', 'stage:둘째 맵'), 들, { 종류: 'STAGE', 곳 })).toBeNull();
  });
});

describe('데이터끼리 비교 · 요구 맞대기 값', () => {
  it('값 파일만 읽는 대봄은 데이터끼리 비교다 — 판에서 본 자리가 하나라도 있으면 아니다', () => {
    expect(데이터만인가({ 대봄: { 값파일: 'Plant' } })).toBe(true);
    expect(데이터만인가({ 대봄: { 값: { 값파일: 'Spawner', 칸: 'Wave.Count' }, 조건: { 값파일: 'Wave', 칸: 'Count' }, 기대: [{ 조건값: 6, 값: 6 }, { 조건값: 8, 값: 8 }] } })).toBe(true);
    expect(데이터만인가({ 대봄: { 값: { 주소: 'WaveText' }, 조건: { 값파일: 'Wave', 칸: 'Count' }, 기대: [{ 조건값: 6, 값: '6' }, { 조건값: 8, 값: '8' }] } })).toBe(false);
    expect(데이터만인가({})).toBe(false);
  });

  it('요구 문장에 있어야 할 값은 기대값 · 조건값이다 — 「아님」 · 셈 · 값 파일 통째는 안 낸다', () => {
    expect(대봄적은값({ 대봄: { 값: { 주소: 'Hp' }, 조건: { 주소: 'Wave' }, 기대: [{ 조건값: '웨이브 중', 값: 1 }, { 조건값: '쉬는 중', 값: { 아님: 1 } }] } })).toEqual([1, '웨이브 중', '쉬는 중']);
    expect(대봄적은값({ 대봄: { 셈: { 항: [], 합: {} } } })).toEqual([]);
    expect(대봄적은값({ 대봄: { 값파일: 'Plant' } })).toEqual([]);
  });
});
