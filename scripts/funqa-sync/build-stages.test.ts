// build-stages 순수 함수 — 출현 다시 매기기 · 심을 자리 후보 · 빌드 타입 이름 짝
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { type 모델, 세계만들기 } from '@platform/kit/gameplay';
import { 가까운길, 능력치짝, 막기거리, 맵들, 보스길넣기, 보스주소, 보스출현초, 세계글고치기, 소환타입, 자리후보만들기, 출현다시매기기, 출현자리붙이기, 타입이름 } from './build-stages.js';

describe('출현다시매기기', () => {
  it('길마다 출현 목록을 돌아가며 간격(SpawnInverval)만큼씩 내보내고 한 마리마다 처음초(SpawnDelay)와 한 프레임(1/60초)을 기다린다 · 첫 적은 웨이브가 시작하자마자 · 보스는 마지막 적의 기다림이 끝나자마자다 (FQS-F4-02)', () => {
    const 길1 = [{ 길: '길1', 수: 15, 간격: 2, 종류: '유령', 처음초: 0.4 }, { 길: '길1', 수: 5, 간격: 1, 종류: '원거리', 처음초: 0.4 }, { 길: '길1', 수: 3, 간격: 1, 종류: '빨강', 처음초: 0.3 }];
    const r = 출현다시매기기([...길1, ...길1.map((o) => ({ ...o, 길: '길2' })), { 길: '길1', 수: 1, 간격: 0, 종류: '보스', 처음초: 1.5 }]);
    const 하나 = r.filter((o) => o.길 === '길1' && o.종류 !== '보스');
    expect(하나.slice(0, 5).map((o) => [o.종류, o.수, o.처음초, o.간격])).toEqual([['유령', 2, 0, 0.417], ['원거리', 1, 0.833, 0.417], ['빨강', 1, 1.25, 0.317], ['유령', 2, 1.567, 0.417], ['원거리', 1, 2.4, 0.417]]);
    // 지옥 고요한 유적지 4인 실제(2026-12-12): 1웨이브 23번째 출현이 첫 출현 8.75초 뒤 — 같은 규칙으로 8.87초
    const 끝 = Math.max(...하나.map((o) => o.처음초 + (o.수 - 1) * o.간격));
    expect(Math.round(끝 * 100) / 100).toBe(8.87);
    for (const k of ['유령', '원거리', '빨강']) expect(하나.filter((o) => o.종류 === k).reduce((a, o) => a + o.수, 0)).toBe(길1.find((o) => o.종류 === k)!.수);
    expect(r.filter((o) => o.길 === '길2')).toHaveLength(하나.length);
    expect(r.find((o) => o.종류 === '보스')).toMatchObject({ 처음초: expect.closeTo(끝 + 0.417, 2), 간격: 0 });
    expect(출현다시매기기([{ 길: '왼', 수: 1, 간격: 0, 종류: '큰유령', 처음초: 1.5 }])).toEqual([{ 길: '왼', 수: 1, 간격: 1.517, 종류: '큰유령', 처음초: 0 }]);
  });
});

describe('보스출현초', () => {
  it('1스테이지 6웨이브 목록(유령 40 · 빨간 악마 20 · 1.52초 차례)은 마지막 적 1.52초 뒤인 91.2초다. 실제 9회 모두 첫 적 91.0초 뒤에 나왔다', () => {
    expect(보스출현초([{ 길: '왼', 수: 40, 간격: 1.52, 종류: '유령6', 처음초: 0 }, { 길: '왼', 수: 20, 간격: 1.52, 종류: '빨간악마6', 처음초: 60.8 }])).toBe(91.2);
  });
});

describe('보스 길 — 게임이 판마다 무작위로 고른다 (FQS-F4-02)', () => {
  const 읽 = (곳: string): never => JSON.parse(readFileSync(new URL(곳, import.meta.url), 'utf8')) as never;
  const m = (읽('./data/stages/winter2_lumi.json') as { 모델: 모델 }).모델;
  it('보스주소는 맵 10개의 보스 프리팹을 모두 잡고 중간보스 · 일반 적은 안 잡는다', () => {
    const 주소 = (이름: string): string => `/PooledObjectsRoot/${이름}/${이름}(Clone)`;
    const 이름들 = 맵들.map(([파일]) => { const 근 = (읽(`./data/stages/calc/${파일}.json`) as { 근거들: Record<string, string> }).근거들; return (근['적종류.보스'] ?? 근['적종류.큰유령보스'])!.split(':')[1]!; });
    expect(이름들.filter((x) => !보스주소.test(주소(x)))).toEqual([]);
    expect(보스주소.test(`${주소('B3_2_Boss')}[1]`)).toBe(true);
    expect(['B3_2_MiddleBoss_Wave4', 'B1_MiddleBoss', 'B4_2_MiddleBoss_6', 'B3_2_MonsterGhost_Wave6'].filter((x) => 보스주소.test(주소(x)))).toEqual([]);
  });
  it('가까운길은 보스가 처음 보인 자리에서 가장 가까운 길 이름이다(표본이 늦어 길 위를 6초쯤 걸은 자리라도)', () => {
    expect([[24, 3.4], [31.9, 19.8]].map((p) => 가까운길(m.길, p as [number, number]))).toEqual(['하나', '하나']);
    expect([[18, 42.2], [11.4, 23.7]].map((p) => 가까운길(m.길, p as [number, number]))).toEqual(['둘', '둘']);
  });
  it('보스길넣기는 보스 출현만 그 길로 바꾸고, 길을 모르는 옛 기록이면 모델 그대로다', () => {
    const 바뀐 = 보스길넣기(m, '둘');
    expect(바뀐.웨이브.at(-1)!.출현.filter((o) => o.종류 === '보스').map((o) => o.길)).toEqual(['둘']);
    expect(바뀐.웨이브.map((w) => w.출현.filter((o) => o.종류 !== '보스'))).toEqual(m.웨이브.map((w) => w.출현.filter((o) => o.종류 !== '보스')));
    expect(보스길넣기(m, undefined)).toBe(m);
  });
});

describe('맵 모델', () => {
  it('모든 맵의 담당은 그 맵 세계수 자리다(1스테이지 왼쪽 길 끝은 근거 없이 놓기를 한쪽에 몰았다)', () => {
    for (const [파일] of 맵들) {
      const m = JSON.parse(readFileSync(new URL(`./data/stages/${파일}_lumi.json`, import.meta.url), 'utf8')).모델 as 모델;
      expect([파일, m.담당]).toEqual([파일, m.지킬것.자리]);
    }
  });
  it('모든 맵의 모든 웨이브는 시작하자마자 첫 적이 나오고, 보스는 마지막 일반 적 바로 뒤다(메리 크리스마스 실제 7회 35.2초 · 1스테이지 실제 9회 91.0초)', () => {
    const 보스초: Record<string, number> = {};
    for (const [파일] of 맵들) {
      const m = JSON.parse(readFileSync(new URL(`./data/stages/${파일}_lumi.json`, import.meta.url), 'utf8')).모델 as 모델;
      expect([파일, m.웨이브.map((w) => Math.min(...w.출현.map((o) => o.처음초)))]).toEqual([파일, m.웨이브.map(() => 0)]);
      보스초[파일] = m.웨이브.at(-1)!.출현.find((o) => (m.적종류[o.종류] as { 보스?: boolean }).보스)!.처음초;
    }
    expect(보스초.winter2).toBeCloseTo(35.2, 1);
    expect(Math.abs(보스초.winter! - 91)).toBeLessThan(0.3);
  });
  it('자리 후보는 모두 막는 물체에서 화분 반지름 1.4 + 도우미 오차 0.45 넘게 떨어져 있다(1스테이지는 손으로 고른 자리라 뺀다)', () => {
    const 막기표 = JSON.parse(readFileSync(new URL('./data/stages/plant-blocking.json', import.meta.url), 'utf8')).장면 as Record<string, { 모양: Parameters<typeof 막기거리>[0] }[]>;
    for (const [파일, 장면] of 맵들.filter(([파일]) => 파일 !== 'winter')) {
      const m = JSON.parse(readFileSync(new URL(`./data/stages/${파일}_lumi.json`, import.meta.url), 'utf8')).모델 as 모델;
      expect([파일, m.자리후보.filter((p) => 막기표[장면]!.some((x) => 막기거리(x.모양, p as [number, number]) < 1.85 - 1e-9))]).toEqual([파일, []]);
    }
  });
  it('Blaster 발사 간격은 실제로 잰 22번의 평균 0.827초다(동작 0.5초 + 찾기 0.33초로 셈한 0.83 이 아니다)', () => {
    for (const [파일] of 맵들) {
      const m = JSON.parse(readFileSync(new URL(`./data/stages/${파일}_lumi.json`, import.meta.url), 'utf8')).모델 as 모델;
      expect([파일, [...new Set(m.설치물종류.Blaster!.레벨.map((l) => l.간격))]]).toEqual([파일, [0.827]]);
    }
  });
  it('출현 자리를 잰 맵은 길이 출현 자리에서 시작하고 그다음이 계산 파일의 첫 웨이포인트다', () => {
    const 표 = JSON.parse(readFileSync(new URL('./data/stages/spawn-points.json', import.meta.url), 'utf8')).장면 as Record<string, Record<string, [number, number]>>;
    for (const [파일, 장면] of 맵들) {
      const 자리들 = 표[장면];
      if (자리들 === undefined) continue;
      const m = JSON.parse(readFileSync(new URL(`./data/stages/${파일}_lumi.json`, import.meta.url), 'utf8')).모델 as 모델;
      const 계 = JSON.parse(readFileSync(new URL(`./data/stages/calc/${파일}.json`, import.meta.url), 'utf8')).길 as Record<string, [number, number][]>;
      for (const [길, 자리] of Object.entries(자리들)) expect([파일, 길, m.길[길]!.slice(0, 2)]).toEqual([파일, 길, [자리, 계[길]![0]]]);
    }
  });
});

describe('출현자리붙이기', () => {
  it('출현 자리가 있는 길만 그 자리를 맨 앞에 붙이고 나머지 길은 그대로 둔다', () => {
    const 길 = { 길1: [[15.99, 36.82], [37.63, 33.95]] as [number, number][], 길2: [[37.87, 59.04], [34.73, 36.92]] as [number, number][] };
    expect(출현자리붙이기(길, { 길1: [6.6, 36.8] })).toEqual({ 길1: [[6.6, 36.8], [15.99, 36.82], [37.63, 33.95]], 길2: 길.길2 });
    expect(출현자리붙이기(길, undefined)).toEqual(길);
  });
});

describe('자리후보만들기', () => {
  const 칸 = '1'.repeat(20 * 20);
  const 격 = { 최소i: 0, 최소j: 0, 너비: 20, 높이: 20, 칸 };
  it('걸을 수 있는 짝수 칸 가운데 심기 금지 충돌체와 반지름 안에서 안 겹치고 길에서 6 안 · 세계수 둘레 밖인 칸만 낸다', () => {
    const 길막기 = [{ 중심: [9.5, 10] as [number, number], 반: [10, 1.2] as [number, number], 각: 0 }];
    const r = 자리후보만들기(격, { 길: [[0, 10], [19, 10]] }, [18, 18], 2.3, 길막기, 1.4);
    expect(r.every(([x, y]) => (x - 0.5) % 2 === 0 && (y - 0.5) % 2 === 0)).toBe(true);
    expect(r.every(([x, y]) => 막기거리(길막기[0]!, [x, y]) >= 1.4 && Math.abs(y - 10) <= 6)).toBe(true);
    expect(r.some(([x, y]) => Math.hypot(x - 18, y - 18) < 2.3)).toBe(false);
    expect(r).toContainEqual([4.5, 14.5]);
    expect(r).not.toContainEqual([4.5, 10.5]);
    expect(자리후보만들기(격, { 길: [[0, 10], [19, 10]] }, [18, 18], 2.3, [], 1.4).some(([, y]) => Math.abs(y - 10) < 1.4)).toBe(false);
  });
  it('막는 물체까지 여유가 도우미 오차 0.45 보다 좁은 칸은 1칸 안에서 여유가 되는 가장 가까운 지점으로 옮긴다 (FQS-F4-02 "자리 막힘" 9번이 모두 여유 0.23 아래였다)', () => {
    // 상자 위쪽 가장자리가 z 12.9 라 (4.5,14.5) 는 반지름 1.4 를 빼면 0.2 남는다. 0.45 가 되려면 0.3 물러나야 한다
    const 상자 = { 중심: [10, 10] as [number, number], 반: [10, 2.9] as [number, number], 각: 0 };
    const r = 자리후보만들기(격, { 길: [[0, 10], [19, 10]] }, [18, 18], 2.3, [상자], 1.4);
    expect(r).toContainEqual([4.5, 14.8]);
    expect(r).not.toContainEqual([4.5, 14.5]);
    expect(r.every((p) => 막기거리(상자, p) >= 1.4 + 0.45 - 1e-9)).toBe(true);
  });
  it('1칸 안에 그런 지점이 없으면 뺀다 · 격자 밖이나 막힌 칸으로는 옮기지 않는다', () => {
    // 위아래 상자 사이가 좁아 어디로 옮겨도 여유가 0.2 다
    const 상자들 = [[10, 2.9], [19, 2.9]].map(([z, 반]) => ({ 중심: [10, z] as [number, number], 반: [10, 반] as [number, number], 각: 0 }));
    expect(자리후보만들기(격, { 길: [[0, 10], [19, 10]] }, [18, 40], 2.3, 상자들, 1.4).filter(([, z]) => z > 12)).toEqual([]);
    // 오른쪽 위아래의 구 둘을 피하려면 왼쪽으로 0.7 물러나야 한다. (4.5,14.5) 는 옆 칸이 열렸으면 (3.8,14.5) 로 가고 막혔으면 빠진다. (0.5,14.5) 는 왼쪽이 격자 밖이라 빠진다
    const 구둘 = (x: number) => [17.098, 11.902].map((z) => ({ 중심: [x + 1.5, z] as [number, number], 반지름: 1.55 }));
    const 옆줄 = (칸들: string, x: number) => 자리후보만들기({ ...격, 칸: 칸들 }, { 길: [[0, 10], [19, 10]] }, [18, 40], 2.3, 구둘(x), 1.4).filter(([a, z]) => Math.abs(a - x) <= 1 && Math.abs(z - 14.5) < 1);
    expect(옆줄(칸, 4.5)).toEqual([[3.8, 14.5]]);
    expect(옆줄(Array.from({ length: 400 }, (_, k) => (k % 20 === 3 ? '2' : '1')).join(''), 4.5)).toEqual([]);
    expect(옆줄(칸, 0.5)).toEqual([]);
  });
  it('막힌 칸은 후보가 아니다', () => {
    expect(자리후보만들기({ ...격, 칸: '2'.repeat(20 * 20) }, { 길: [[0, 10], [19, 10]] }, [18, 18], 2.3, [], 1.4)).toEqual([]);
  });
});

describe('막기거리', () => {
  it('구는 중심 거리 − 반지름, 상자는 각도만큼 돌린 가장자리까지', () => {
    expect(막기거리({ 중심: [0, 0], 반지름: 1 }, [3, 0])).toBeCloseTo(2);
    expect(막기거리({ 중심: [0, 0], 반: [2, 1], 각: 0 }, [0, 3])).toBeCloseTo(2);
    expect(막기거리({ 중심: [0, 0], 반: [2, 1], 각: 90 }, [0, 3])).toBeCloseTo(1);
    expect(막기거리({ 중심: [0, 0], 반: [2, 1] }, [0, 0])).toBeLessThan(0);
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

describe('소환타입', () => {
  const 타입들 = { B3_2_MonsterSlimeMiniData_Wave5: {}, B5_MonsterSlimeMiniData_Wav5: {}, 'B4_MonsterBeholderData_Wave 3': {}, MonsterBeholderData: {} };
  it('슬라임은 같은 웨이브 미니 슬라임 2마리 · 미믹은 비홀더 1마리 · 그 밖은 null', () => {
    expect(소환타입('B3_2_MonsterSlimeData_Wave5', 5, 타입들)).toEqual({ 타입: 'B3_2_MonsterSlimeMiniData_Wave5', 수: 2 });
    expect(소환타입('B5_MonsterSlimeData_Wave5', 5, 타입들)).toEqual({ 타입: 'B5_MonsterSlimeMiniData_Wav5', 수: 2 });
    expect(소환타입('B4_MonsterMimicData_Wave 3', 3, 타입들)).toEqual({ 타입: 'B4_MonsterBeholderData_Wave 3', 수: 1 });
    expect(소환타입('B1_MonsterMimicData_Wave 9', 3, 타입들)).toEqual({ 타입: 'MonsterBeholderData', 수: 1 });
    expect(소환타입('B3_2_MonsterGhostData_Wave1', 0, 타입들)).toBeNull();
  });
});

describe('세계글고치기', () => {
  it('1스테이지 세계 코드의 고칠 자리를 모두 한 번씩 고친다', () => {
    const 글 = JSON.parse(readFileSync(new URL('./data/rules_code2_lumi.json', import.meta.url), 'utf8')).모델.세계글 as string;
    const r = 세계글고치기(글);
    for (const 새 of ['공격간격 ?? 2.3', '닿음: false, 나온: 지금 });', '때림: 지금 + 2, 나온: 지금 });', '기절스킬', 't.기절끝 > 지금 && 지금 >= t.기절시작', '죽으면소환', 'm.기절씨 ?? 0', 'm.쉬는초인원별 ? m.쉬는초인원별[']) expect(r).toContain(새);
    expect(r.split('Math.trunc(종.체력 * ([1, 1.5, 1.75, 2][(m.인원 ?? 1) - 1] ?? 1))').length).toBe(4);
  });
  it('폭탄은 범위 안의 다른 고양이를 3초 기절시키고 고기 (고기 + 3) / 4 를 떨어뜨린다 · 던진 고양이는 안 걸린다 · 7초 면역 · 쿨은 고양이마다', () => {
    const 룰 = JSON.parse(readFileSync(new URL('./data/rules_code2_lumi.json', import.meta.url), 'utf8')).모델.세계글 as string;
    const 본 = JSON.parse(readFileSync(new URL('./data/stages/fall_lumi.json', import.meta.url), 'utf8')).모델 as 모델;
    const 공 = { 간격: 0.55, 공격력: 20, 사거리: 2 };
    const 세 = 세계만들기({ ...본, 세계글: 세계글고치기(룰), 팀: [{ 종류: '루미', 공격: 공 }, { 종류: '보보', 공격: 공 }] });
    세.자리들?.(JSON.stringify([[0, 0], [3, 0]]));
    const 본다 = (k: number) => { 세.캐릭터?.(k); return 세.읽기(); };
    본다(0);
    expect(세.아이템('폭탄', -1, 1, 0, 0)).toBe(true);
    expect(본다(0).쓰러짐까지).toBe(0);
    expect(본.재화.시작).toBe(30);
    expect([본다(1).쓰러짐까지, 본다(1).재화]).toEqual([3, 22]);
    expect(세.떨어진()).toHaveLength(8);
    expect(세.쿨('아이템', '폭탄')).toBe(0);
    본다(0);
    expect(세.쿨('아이템', '폭탄')).toBe(5);
    세.아이템('폭탄', -1, 1, 0, 5);
    expect(본다(1).쓰러짐까지).toBe(3);
    본다(0);
    세.아이템('폭탄', -1, 1, 0, 10);
    expect(본다(1).쓰러짐까지).toBe(13);
    const 함께 = 세계만들기({ ...본, 세계글: 세계글고치기(룰), 재화함께: true, 팀: [{ 종류: '루미', 공격: 공 }, { 종류: '보보', 공격: 공 }] });
    함께.자리들?.(JSON.stringify([[0, 0], [3, 0]]));
    함께.아이템('폭탄', -1, 1, 0, 0);
    expect([함께.읽기().재화, 함께.떨어진().length]).toEqual([52, 8]);
  });
  it('판 중간에서 이으면 고양이마다 시작 상태 팀의 고기에서 잇고, 팀이 없으면 모두 재화에서 잇는다', () => {
    const 룰 = JSON.parse(readFileSync(new URL('./data/rules_code2_lumi.json', import.meta.url), 'utf8')).모델.세계글 as string;
    const 본 = JSON.parse(readFileSync(new URL('./data/stages/fall_lumi.json', import.meta.url), 'utf8')).모델 as 모델;
    const 팀 = [{ 종류: '루미' }, { 종류: '보보' }];
    const 시작 = { 지킬것: 50, 재화: 7, 자리: [0, 0] as [number, number], 설치물: [], 떨어진: [], 첫웨이브까지초: 10 };
    const 고기들 = (m: 모델) => { const 세 = 세계만들기({ ...m, 세계글: 세계글고치기(룰), 팀 }); return [0, 1].map((k) => (세.캐릭터?.(k), 세.읽기().재화)); };
    expect(고기들({ ...본, 시작 })).toEqual([7, 7]);
    expect(고기들({ ...본, 시작: { ...시작, 팀: [{ 자리: [0, 0], 재화: 40 }, { 자리: [3, 0], 재화: 2 }] } })).toEqual([40, 2]);
  });
  it('첫 웨이브 대기는 인원과 상관없이 웨이브 쉬는초(PreTime)이고 인원별 쉬는 시간은 웨이브 사이에만 쓴다', () => {
    const 룰 = JSON.parse(readFileSync(new URL('./data/rules_code2_lumi.json', import.meta.url), 'utf8')).모델.세계글 as string;
    const 본 = JSON.parse(readFileSync(new URL('./data/stages/fall_lumi.json', import.meta.url), 'utf8')).모델 as 모델;
    const 세 = 세계만들기({ ...본, 세계글: 세계글고치기(룰), 인원: 4, 쉬는초인원별: [40, 30, 20, 20] } as 모델);
    let 첫 = -1;
    for (let n = 0; n <= 600 && 첫 < 0; n += 1) { 세.흘리기(n / 10, 0, 0); if (세.적들().length > 0) 첫 = n / 10; }
    expect(첫).toBe(본.웨이브[0]!.쉬는초);
  });
  it('한적에 식물(Blaster)은 레벨 타깃수만큼의 탄을 한 적에게 모두 쏜다 · 아니면 서로 다른 적에게 한 발씩', () => {
    const 룰 = JSON.parse(readFileSync(new URL('./data/rules_code2_lumi.json', import.meta.url), 'utf8')).모델.세계글 as string;
    const 본 = JSON.parse(readFileSync(new URL('./data/stages/winter_lumi.json', import.meta.url), 'utf8')).모델 as 모델;
    const 처치초 = (한적에: boolean) => {
      const 세 = 세계만들기({ ...본, 세계글: 세계글고치기(룰), 재화: { ...본.재화, 시작: 999 }, 설치물종류: { ...본.설치물종류, Blaster: { ...본.설치물종류.Blaster!, 한적에 } as 모델['설치물종류'][string] },
        적종류: { ...본.적종류, 단단: { 이름: '단단', 체력: 600, 속도: 1, 닿으면피해: 0, 끝초당피해: 0.5, 보상: 1 } }, 웨이브: [{ 보스: false, 이름: '시험', 쉬는초: 1, 출현: [{ 종류: '단단', 수: 1, 간격: 0, 길: '왼', 처음초: 0 }] }] } as 모델);
      expect(세.놓기('Blaster', 6.87, 3.74, true)).toBe(true);
      for (let i = 0; i < 3; i += 1) 세.키우기(세.설치물들()[0]!.번호);
      for (let n = 0; n < 600; n += 1) { 세.흘리기(n / 10, 0, 0); if (n > 20 && 세.적들().length === 0) return n / 10; }
      return Infinity;
    };
    expect(처치초(true)).toBeLessThan(6);
    expect(처치초(false)).toBeGreaterThan(12);
  });
  it('Blaster 는 길 끝에 닿은 적보다 자기에게 더 가까운 적을 쏜다(PlantAI.FindTargetServerRPC 거리 정렬)', () => {
    const 룰 = JSON.parse(readFileSync(new URL('./data/rules_code2_lumi.json', import.meta.url), 'utf8')).모델.세계글 as string;
    const 본 = JSON.parse(readFileSync(new URL('./data/stages/winter_lumi.json', import.meta.url), 'utf8')).모델 as 모델;
    const 단단 = { 이름: '단단', 체력: 100000, 속도: 100, 닿으면피해: 0, 끝초당피해: 0.5, 보상: 1 };
    const 세 = 세계만들기({ ...본, 세계글: 세계글고치기(룰), 재화: { ...본.재화, 시작: 999 }, 설치물종류: { ...본.설치물종류, Blaster: { ...본.설치물종류.Blaster!, 한적에: true } as 모델['설치물종류'][string] },
      적종류: { ...본.적종류, 단단, 약한: { ...단단, 이름: '약한', 체력: 1 } },
      웨이브: [{ 보스: false, 이름: '시험', 쉬는초: 1, 출현: [{ 종류: '단단', 수: 1, 간격: 0, 길: '오른', 처음초: 0 }, { 종류: '약한', 수: 1, 간격: 0, 길: '왼', 처음초: 20 }] }] } as 모델);
    // 화분 (17,36) 은 오른쪽 길 끝 (23.9,40.2) 에서 8.1, 왼쪽 길 끝 (16.7,40) 에서 4 떨어져 있다. 단단한 적이 먼저 오른쪽 끝에 닿아 서 있어도 왼쪽으로 온 약한 적을 쏜다
    expect(세.놓기('Blaster', 17, 36, true)).toBe(true);
    for (let i = 0; i < 3; i += 1) 세.키우기(세.설치물들()[0]!.번호);
    for (let n = 0; n <= 400; n += 1) 세.흘리기(n / 10, 0, 0);
    expect(세.적들().map((e) => [Math.round(e.x), Math.round(e.z)])).toEqual([[24, 40]]);
  });
  it('웨이브는 마지막 적이 죽고 3초 뒤(시체가 사라져 남은 적 수가 줄 때)에 닫힌다', () => {
    const 룰 = JSON.parse(readFileSync(new URL('./data/rules_code2_lumi.json', import.meta.url), 'utf8')).모델.세계글 as string;
    const 본 = JSON.parse(readFileSync(new URL('./data/stages/winter_lumi.json', import.meta.url), 'utf8')).모델 as 모델;
    const 세 = 세계만들기({ ...본, 세계글: 세계글고치기(룰), 재화: { ...본.재화, 시작: 999 },
      적종류: { ...본.적종류, 약한: { 이름: '약한', 체력: 1, 속도: 1, 닿으면피해: 0, 끝초당피해: 0.5, 보상: 1 } }, 웨이브: [{ 보스: false, 이름: '시험', 쉬는초: 1, 출현: [{ 종류: '약한', 수: 1, 간격: 0, 길: '왼', 처음초: 0 }] }] } as 모델);
    expect(세.놓기('Blaster', 6.87, 3.74, true)).toBe(true);
    let 죽은초 = Infinity;
    for (let n = 0; n < 300; n += 1) {
      const t = n / 10;
      세.흘리기(t, 0, 0);
      if (n > 10 && 세.적들().length === 0 && 죽은초 === Infinity) 죽은초 = t;
      if (세.끝내기(t) === '이김') { expect(t - 죽은초).toBeCloseTo(3, 0); return; }
    }
    throw new Error('웨이브가 안 닫혔다');
  });
  it('키우기도 체력이 80% 아래인 식물은 고기 한 덩이에 체력 1씩 치료부터 하고, 남은 고기는 식물에 쌓여 다 차면 레벨이 오른다', () => {
    const 룰 = JSON.parse(readFileSync(new URL('./data/rules_code2_lumi.json', import.meta.url), 'utf8')).모델.세계글 as string;
    const 본 = JSON.parse(readFileSync(new URL('./data/stages/winter_lumi.json', import.meta.url), 'utf8')).모델 as 모델;
    const 세계 = (지갑: number) => 세계만들기({ ...본, 세계글: 세계글고치기(룰), 재화: { ...본.재화, 시작: 지갑 }, 시작: { 지킬것: 50, 재화: 지갑, 자리: [0, 0], 설치물: [{ 종류: 'Blaster', 레벨: 1, 자리: [6.87, 3.74], 유지: 0.2 }], 떨어진: [], 첫웨이브까지초: 100 } } as 모델);
    const 키움 = (세: ReturnType<typeof 세계>) => {
      const 됨 = 세.키우기(세.설치물들()[0]!.번호);
      const t = 세.설치물들()[0]!;
      return [됨, t.레벨, t.유지] as const;
    };
    expect(키움(세계(4))).toEqual([false, 0, 4]);
    expect(키움(세계(8))).toEqual([true, 1, 5]);
    const 세 = 세계(6);
    expect(키움(세)).toEqual([false, 0, 4]);
    세.재현줍기(0, 0);
    세.재현줍기(0, 0);
    expect(키움(세)).toEqual([true, 1, 5]);
  });
  it('고칠 자리가 없으면 던진다', () => {
    expect(() => 세계글고치기('다른 세계 코드')).toThrow('고칠 자리');
  });
});

describe('화분 발사 간격', () => {
  const 읽 = (곳: string): string => readFileSync(new URL(곳, import.meta.url), 'utf8');
  const 룰 = JSON.parse(읽('./data/rules_code2_lumi.json')).모델.세계글 as string;
  const 본 = JSON.parse(읽('./data/stages/winter_lumi.json')).모델 as 모델;
  it.each([['작성 AI 가 복사하는 예시 세계', () => 읽('../../.claude/skills/tpx-author/references/funqa-world-example.js')], ['싱크 맵 모델 세계', () => 세계글고치기(룰)]])('%s 는 이어 쏘는 동안 0.83초 간격을 0.9초로 올리지 않는다', (_이름, 세계글) => {
    const 처치초 = (발수: number): number => {
      const 세 = 세계만들기({ ...본, 세계글: 세계글(), 재화: { ...본.재화, 시작: 999 }, 설치물종류: { ...본.설치물종류, Blaster: { ...본.설치물종류.Blaster!, 레벨: 본.설치물종류.Blaster!.레벨.map((l) => ({ ...l, 간격: 0.83 })) } },
        적종류: { ...본.적종류, 단단: { 이름: '단단', 체력: 10 * 발수, 속도: 0.001, 닿으면피해: 0, 끝초당피해: 0.5, 보상: 1 } }, 웨이브: [{ 보스: false, 이름: '시험', 쉬는초: 1, 출현: [{ 종류: '단단', 수: 1, 간격: 0, 길: '왼', 처음초: 0 }] }] } as 모델);
      expect(세.놓기('Blaster', 본.길.왼![0]![0], 본.길.왼![0]![1] + 3, true)).toBe(true);
      for (let n = 0; n < 600; n += 1) { 세.흘리기(n / 10, 0, 0); if (n > 20 && 세.적들().length === 0) return n / 10; }
      return Infinity;
    };
    // 탄이 날아가는 시간은 두 번 다 같아 빼면 없어진다 — 마흔한 발과 두 발의 차이는 간격 서른아홉 번이다
    expect(Math.abs(처치초(41) - 처치초(2) - 39 * 0.83)).toBeLessThan(0.15);
  });
});

describe('능력치짝', () => {
  const 타입들 = { B5_MonsterRedDevilData_Wave4: { MaxHP: 109, MaxSpeed: 7 }, B5_2_MonsterRedDevilData_Wave4: { MaxHP: 109, MaxSpeed: 7 }, B1_MonsterGhostData_Wave4: { MaxHP: 178, MaxSpeed: 6 }, B1_MonsterGhostData_Wave9: { MaxHP: 178, MaxSpeed: 6 } };
  it('같은 접두(두 번째 단계 접두는 빼고)에서 체력 · 속도가 같은 타입이 하나면 그것', () => {
    expect(능력치짝({ 체력: 109, 속도: 7 }, 'B5_', 타입들)).toBe('B5_MonsterRedDevilData_Wave4');
  });
  it('없거나 둘 이상이면 null', () => {
    expect(능력치짝({ 체력: 1, 속도: 1 }, 'B5_', 타입들)).toBeNull();
    expect(능력치짝({ 체력: 178, 속도: 6 }, 'B1_', 타입들)).toBeNull();
  });
});
