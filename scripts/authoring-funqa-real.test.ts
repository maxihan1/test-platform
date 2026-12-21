// fun QA 실제 플레이 — 클리어 칸(맵 × 인원) 선택 · 시뮬 작전을 따라갈 입력으로 · 가짜 판에서 기록 남기기와 이어 붙이기 · 기록을 리포트 칸으로 · 주의 문장 (도메인/게임-플레이 "fun QA 작성" "실제 플레이")
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { afterAll, describe, expect, it } from 'vitest';

import type { 따라갈 } from '@platform/kit/gameplay';

import { 가짜판, 기본, 모델로, 사이, 중 } from '../packages/kit/src/gameplay/followFake.js';
import { 리포트검사 } from '../apps/admin/src/authoring/funQa.js';
import { 작전검사 } from '../apps/admin/src/authoring/funQaPlan.js';
import type { 시뮬실제 } from '../apps/admin/src/authoring/funQaSim.js';
import { 기록파일, 묶음읽기, 따라갈만들기, 따라갈쓰기, 따라갈파일, 못함, 실제읽기, 실제할칸들, 저장할작전, 작전만들기, 작전칸들, 캐릭터따라갈, 펀QA준비 } from './authoring-funqa-real.js';
import { 실제세션만들기 } from './authoring-funqa.js';
import { 리포트만들기, 실제덧붙이기 } from './authoring-funqa-report.js';
import { type 맵결과, 맵시뮬 } from './authoring-funqa-sim.js';
import { 맵, 설계본, 자료만들기, 자료지우기 } from './authoring-funqa.fixture.js';

afterAll(자료지우기);

const d = 자료만들기();
const 설 = 설계본();
const 결과 = 맵시뮬(d, 설, 맵, [1, 2]);

describe('실제로 플레이할 칸과 따라갈 입력', () => {
  it('시뮬이 클리어한 칸을 인원 적은 칸부터 먼저, 클리어하지 못한 칸은 그 뒤에 선택한다', () => {
    const 칸들 = 실제할칸들([결과]);
    expect(칸들.map((c) => [c.맵, c.인원, c.팀.팀.length, c.이김])).toEqual([[맵, 1, 1, true], [맵, 2, 2, true]]);
    const 일P진: 맵결과 = { ...결과, 칸들: 결과.칸들.map((c) => ({ ...c, 최선: c.최선 === null || c.인원 !== 1 ? c.최선 : { ...c.최선, 이김: false } })) };
    expect(실제할칸들([일P진]).map((c) => [c.인원, c.이김])).toEqual([[2, true], [1, false]]);
  });

  it('따라갈 입력은 시뮬과 같은 캐릭터 값 · 작전 변수를 모델에 싣고, 다시 계산도 그 정책 하나만 본다', () => {
    const 칸 = 실제할칸들([결과])[0]!;
    const 갈 = 따라갈만들기(d, 설, 칸);
    const a = 칸.팀.작전![0]!;
    expect(갈.버금).toEqual([]);
    expect(갈.모델.정책들).toEqual([갈.정책]);
    expect(갈.모델.문턱후보).toEqual({});
    expect(갈.모델.캐릭터.걷기속도).toBe(2);
    expect(갈.모델.팀).toEqual([{ 종류: '가', 공격: { 사거리: 1, 공격력: 10, 간격: 1 } }]);
    expect(갈.모델).toMatchObject({ 줍기순서: a.줍기순서, 자리무게: a.자리무게, 역할습관: true });
    expect(갈.모델.담당 !== undefined).toBe(a.담당 >= 0);
  });

  it('저장할 작전은 칸 키로 세계 코드를 한 번만 싣고 서버 검사를 Pass 한다. 따라갈 파일은 그 작전에 세계 코드를 다시 넣어 칸마다 쓴다', () => {
    const 칸 = 실제할칸들([결과])[0]!;
    const 작전 = 작전만들기(d, 설, [칸]);
    const 키 = `${맵}@1P`;
    expect(작전검사(작전)).toBe(작전);
    expect(작전.maps[키]).toMatchObject({ character: '가', waves: 칸.웨이브수 });
    expect('세계글' in (작전.maps[키]!.follow.모델 as object)).toBe(false);
    따라갈쓰기(d, 작전, null);
    const 쓴 = JSON.parse(readFileSync(따라갈파일(d, 키), 'utf8')) as 따라갈;
    expect(쓴).toEqual(따라갈만들기(d, 설, 칸));
    expect(작전칸들(작전)).toEqual([{ 키, 캐릭터: '가', 설치물: 칸.팀.역할[0]?.설치물 ?? '-', 웨이브수: 칸.웨이브수 }]);
  });

  it('2P 칸은 모델 하나와 캐릭터 작전들로 저장하고, 따라갈 파일은 캐릭터마다 팀(작전들 · 내 번호)을 단 따라갈 배열이다', () => {
    const 칸 = 실제할칸들([결과]).find((c) => c.인원 === 2)!;
    const 키 = `${맵}@2P`;
    const 작전 = 작전만들기(d, 설, [칸]);
    expect(작전검사(작전)).toBe(작전);
    const f = 작전.maps[키]!.follow as { 모델: object; 작전들: { 종류: string }[] };
    expect(f.작전들.map((c) => c.종류)).toEqual(칸.팀.팀);
    expect('세계글' in f.모델).toBe(false);
    expect(작전.maps[키]).toMatchObject({ character: 칸.팀.팀.join(' + '), loadout: 칸.팀.역할.map((r) => r.설치물).join(' / ') });
    따라갈쓰기(d, 작전, null);
    const 쓴 = JSON.parse(readFileSync(따라갈파일(d, 키), 'utf8')) as 따라갈[];
    expect(쓴.map((g) => g.팀?.나)).toEqual([0, 1]);
    expect(쓴[1]!.정책).toEqual(쓴[1]!.팀!.작전들[1]!.정책);
    expect(쓴[1]!.모델.캐릭터.걷기속도).toBe(쓴[1]!.팀!.작전들[1]!.걷기속도);
    expect(쓴[0]!.모델.세계글).toBe(작전.world === '' ? undefined : 작전.world);
  });

  it('서버로 보낼 작전이 상한을 넘으면 인원 많은 칸부터 빼고, 1P 칸만으로도 넘으면 보내지 않는다', () => {
    const 작전 = 작전만들기(d, 설, 실제할칸들([결과]));
    const 전체 = new TextEncoder().encode(JSON.stringify(작전)).length;
    const 하나 = new TextEncoder().encode(JSON.stringify({ world: 작전.world, maps: { [`${맵}@1P`]: 작전.maps[`${맵}@1P`] } })).length;
    expect(저장할작전(작전, 전체)).toEqual(작전);
    expect(Object.keys(저장할작전(작전, 하나)!.maps)).toEqual([`${맵}@1P`]);
    expect(저장할작전(작전, 하나 - 1)).toBeNull();
  });

  it('상한을 넘으면 시뮬이 클리어하지 못한 칸을 인원과 상관없이 먼저 뺀다 — 클리어한 2P 칸이 클리어하지 못한 1P 칸보다 남는다', () => {
    const 작전 = 작전만들기(d, 설, 실제할칸들([결과]));
    const 이P만 = new TextEncoder().encode(JSON.stringify({ world: 작전.world, maps: { [`${맵}@2P`]: 작전.maps[`${맵}@2P`] } })).length;
    expect(Object.keys(저장할작전(작전, 이P만, new Set([`${맵}@1P`]))!.maps)).toEqual([`${맵}@2P`]);
  });

  it('맵 열 곳 × 1P~4P 에 칸마다 모델이 20KB 인 실제 측정 크기면 기본 상한으로 40칸을 다 저장한다 — 4P 칸이 빠져 다시 플레이할 수 없었다(#16839)', () => {
    const 칸 = (n: number) => ({ character: '보보', loadout: '해바라기', waves: 3, follow: { 모델: { 길: 'x'.repeat(20_000) }, 작전들: Array.from({ length: n }, () => ({ 정책: 'y'.repeat(1_500) })) } });
    const maps = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [1, 2, 3, 4].map((n) => [`stage:M${i}@${n}P`, 칸(n)] as const)).flat());
    expect(Object.keys(저장할작전({ world: '/* 세계 */', maps })!.maps)).toHaveLength(40);
  });
});

describe('조작 도우미 --funqa — 가짜 판에서 플레이 기록', () => {
  const 판자료 = (): string => {
    const 자료 = 자료만들기();
    const m = 모델로(기본());
    const 갈: 따라갈 = { 모델: m, 정책: m.정책들[0]!, 버금: [] };
    mkdirSync(dirname(따라갈파일(자료, 맵)), { recursive: true });
    writeFileSync(따라갈파일(자료, 맵), JSON.stringify(갈));
    return 자료;
  };
  const 플레이 = async (자료: string, 상태들: Parameters<typeof 가짜판>[0]) => {
    const 판 = 가짜판(상태들);
    const 준비 = 펀QA준비(자료, 맵, 판.덧);
    if (typeof 준비 === 'string') throw new Error(준비);
    await 준비.함수(() => 판.손)(null);
    return 준비.남기기();
  };

  it('끝까지 클리어하면 웨이브마다 마지막으로 읽은 거점 HP 와 함께 clear 로 읽힌다. 같은 맵은 다시 플레이하지 않는다', async () => {
    const 자료 = 판자료();
    expect(await 플레이(자료, [사이(0), 중(1, { 지킬것: 9 }), 사이(1, { 지킬것: 8 }), 중(2, { 지킬것: 7 }), { ...사이(2, { 지킬것: 6 }), 끝: '이김' }])).toBe('이김');
    const 실제 = 실제읽기(자료, 맵, 2);
    expect(실제).toMatchObject({ result: 'clear', reached: 2, hp: [8, 6], why: null });
    expect(실제.sec).toBeGreaterThanOrEqual(0);
    expect(펀QA준비(자료, 맵)).toBe(`${맵} 은 이미 끝까지 플레이했다(이김) — 칸마다 한 번이다`);
  });

  it('PC 녹화 자리를 주면 칸 결과에 녹화 번호와 할당부터 칸 시작까지 초가 실린다 — 4P 플레이를 영상으로 볼 수 없었다(#16839)', async () => {
    const 자료 = 판자료();
    const 판 = 가짜판([사이(0), 중(1, { 지킬것: 9 }), { ...사이(1, { 지킬것: 8 }), 끝: '이김' }]);
    const 준비 = 펀QA준비(자료, 맵, 판.덧, '실제', { 세션: 'hold-0f3a', 잡은때: -90_000 });
    if (typeof 준비 === 'string') throw new Error(준비);
    await 준비.함수(() => 판.손)(null);
    준비.남기기();
    const 조각 = 묶음읽기(자료, 맵)!.조각들[0]!;
    const 실제 = 실제읽기(자료, 맵, 1);
    expect(실제.video?.session).toBe('hold-0f3a');
    expect(실제.video?.from).toBeCloseTo((조각.시작때! + 90_000) / 1000, 2);
    expect(실제.video?.to).toBeCloseTo((조각.시작때! + 조각.걸린초! * 1000 + 90_000) / 1000, 2);
    const r = 리포트만들기([결과], 설, [], 'TST', new Map([[`${맵}@1P`, 실제]]));
    expect('리포트' in 리포트검사(r, 'TST')).toBe(true);
    const 남의길 = 리포트만들기([결과], 설, [], 'TST', new Map([[`${맵}@1P`, { ...실제, video: { session: '../sessions', from: 1, to: 2 } }]]));
    expect(r.sim?.cells.find((c) => c.stage === `${맵}@1P`)?.actual?.video?.session).toBe('hold-0f3a');
    expect(남의길.sim).toBeUndefined();
    const 없이 = 판자료();
    await 플레이(없이, [사이(0), 중(1, { 지킬것: 9 }), { ...사이(1, { 지킬것: 8 }), 끝: '이김' }]);
    expect(실제읽기(없이, 맵, 1).video).toBeUndefined();
  });

  it('칸을 두 번 나눠 부르면 영상 끝은 마지막 조각이 끝난 때다(부르기 사이에 게임이 일시정지된 채 녹화가 흐른다). 사이에 다시 할당돼 녹화 번호가 바뀌면 첫 녹화의 마지막 조각까지만 가리킨다', async () => {
    const 앞조각 = { 행동기록: [], 다시계산: [], 시작때: -200_000, 걸린초: 60, 시작초: 0 };
    for (const 세션 of ['hold-a', 'hold-b']) {
      const 자료 = 판자료();
      writeFileSync(기록파일(자료, 맵), JSON.stringify({ 조각들: [앞조각], hp: [9], 녹화: { 세션: 'hold-a', 잡은때: -300_000 } }));
      const 판 = 가짜판([중(1, { 지킬것: 9 }), { ...사이(1, { 지킬것: 8 }), 끝: '이김' }]);
      const 준비 = 펀QA준비(자료, 맵, 판.덧, '실제', { 세션, 잡은때: 세션 === 'hold-a' ? -300_000 : -1_000 });
      if (typeof 준비 === 'string') throw new Error(준비);
      await 준비.함수(() => 판.손)(null);
      expect(준비.남기기()).toBe('이김');
      const 뒤 = 묶음읽기(자료, 맵)!.조각들[1]!;
      const 실제 = 실제읽기(자료, 맵, 1);
      expect(실제).toMatchObject({ result: 'clear', video: { session: 'hold-a', from: 100 } });
      if (세션 === 'hold-b') expect(실제.video?.to).toBe(160);
      else {
        expect(실제.video?.to).toBeCloseTo((뒤.시작때! + 뒤.걸린초! * 1000 + 300_000) / 1000, 2);
        expect(실제.video!.to - 실제.video!.from).toBeGreaterThan(실제.sec + 100);
      }
    }
  });

  it('지도에 막힘이 있으면 시뮬과 같은 격자 길찾기로 벽을 돌아 걷는다 — 따라갈 파일에는 함수를 못 실어 읽을 때 붙인다(#1472)', async () => {
    const 자료 = 자료만들기();
    const m = 모델로(기본({ 캐릭터: { 자리: [5, 6], 걷기속도: 1 } }));
    mkdirSync(dirname(따라갈파일(자료, 맵)), { recursive: true });
    writeFileSync(따라갈파일(자료, 맵), JSON.stringify({ 모델: m, 정책: m.정책들[0]!, 버금: [] }));
    writeFileSync(join(자료, 'game-map.txt'), '');
    writeFileSync(join(자료, 'game-learned.json'), JSON.stringify({ elements: [{ kind: 'STAGE', key: 맵, name: 맵, learned: { text: 'ㄱ', belief: 'SEEN', data: { 맵: { 걷기: { 값: [[0, -2], [20, 8]] }, 막힘: { 값: [{ 사각형: [[-30, 3], [8, 4]] }] } } } } }] }));
    const 판 = 가짜판([사이(0, { 자리: [5, 6] }), 중(1, { 지킬것: 9 }), { ...사이(1, { 지킬것: 8 }), 끝: '이김' }]);
    const 준비 = 펀QA준비(자료, 맵, 판.덧);
    if (typeof 준비 === 'string') throw new Error(준비);
    await 준비.함수(() => 판.손)(null);
    const 걸은곳 = 판.부름.filter((x) => x.startsWith('걷기 ')).map((x) => x.slice(3).split(',').map(Number));
    expect(걸은곳[0]![0]).toBeGreaterThanOrEqual(8);
    expect(판.부름.slice(-2)).toEqual(['걷기 5,1', '놓기 탑 5,1']);
  });

  it('2P 칸은 판 함수가 준 손동작 배열로 캐릭터마다 따라가기를 같이 실행하고, 첫 캐릭터 기록으로 읽으며 나머지는 동료 조각으로 남긴다', async () => {
    const 자료 = 자료만들기();
    const 키 = `${맵}@2P`;
    const m = 모델로(기본({ 자리후보: [[5, 1], [3, 1]] }));
    const 작전 = { 종류: '가', 걷기속도: 1, 정책: m.정책들[0]! };
    mkdirSync(dirname(따라갈파일(자료, 키)), { recursive: true });
    writeFileSync(따라갈파일(자료, 키), JSON.stringify([0, 1].map((k) => 캐릭터따라갈(m, [작전, 작전], k))));
    const 상태들 = (): Parameters<typeof 가짜판>[0] => [사이(0), 중(1, { 지킬것: 9 }), 사이(1, { 지킬것: 8 }), { ...사이(2, { 지킬것: 7 }), 끝: '이김' }];
    const 판들 = [가짜판(상태들()), 가짜판(상태들())];
    const 준비 = 펀QA준비(자료, 키, 판들[0]!.덧);
    if (typeof 준비 === 'string') throw new Error(준비);
    await expect(준비.함수(() => 판들[0]!.손)(null)).rejects.toThrow('2명 칸이다');
    await 준비.함수(() => 판들.map((p) => p.손))(null);
    expect(준비.남기기()).toBe('이김');
    expect(판들[1]!.부름.length).toBeGreaterThan(0);
    expect(묶음읽기(자료, 키)?.동료조각들?.map((x) => x.length)).toEqual([1]);
    expect(실제읽기(자료, 키, 2)).toMatchObject({ result: 'clear', reached: 2, hp: [8, 7] });
  });

  it('2P 칸에서 한 캐릭터가 오류로 끝나면 나머지 캐릭터도 같이 멈추고, 부르기는 그 오류로 끝난다', async () => {
    const 자료 = 자료만들기();
    const 키 = `${맵}@2P`;
    const m = 모델로(기본({ 자리후보: [[5, 1], [3, 1]] }));
    const 작전 = { 종류: '가', 걷기속도: 1, 정책: m.정책들[0]! };
    mkdirSync(dirname(따라갈파일(자료, 키)), { recursive: true });
    writeFileSync(따라갈파일(자료, 키), JSON.stringify([0, 1].map((k) => 캐릭터따라갈(m, [작전, 작전], k))));
    const 상태들 = (): Parameters<typeof 가짜판>[0] => [사이(0), 중(1, { 지킬것: 9 }), 사이(1, { 지킬것: 8 }), { ...사이(2, { 지킬것: 7 }), 끝: '이김' }];
    const 판들 = [가짜판(상태들()), 가짜판(상태들(), { 걷기: async () => { throw new Error('패드 끊김'); } })];
    const 준비 = 펀QA준비(자료, 키, 판들[0]!.덧);
    if (typeof 준비 === 'string') throw new Error(준비);
    await expect(준비.함수(() => 판들.map((p) => p.손))(null)).rejects.toThrow('패드 끊김');
    const 전 = 판들[0]!.부름.length;
    await new Promise((r) => setTimeout(r, 30));
    expect(판들[0]!.부름.length).toBe(전);
    expect(준비.남기기()).not.toBe('이김');
  });

  it('지면 진 웨이브를 0 으로 끝내고 넘긴 웨이브 수와 이유를 단다. 설치물 없는 게임은 이유의 HP 를 팀 HP 로 부른다', async () => {
    const 자료 = 판자료();
    await 플레이(자료, [사이(0), 중(1, { 지킬것: 9 }), 사이(1, { 지킬것: 9 }), 중(2, { 지킬것: 3 }), { ...중(2, { 지킬것: 0 }), 끝: '짐' }]);
    expect(실제읽기(자료, 맵, 6)).toMatchObject({ result: 'fail', reached: 1, hp: [9, 0], why: '2웨이브에서 실패했습니다(마지막으로 읽은 거점 HP 0)' });
    expect(실제읽기(자료, 맵, 6, undefined, '팀 HP').why).toBe('2웨이브에서 실패했습니다(마지막으로 읽은 팀 HP 0)');
  });

  it('게임에 못 들어간 부르기는 남기지 않고, 기록이 없거나 따라갈 파일이 없으면 이유를 돌려준다', async () => {
    const 자료 = 판자료();
    const 준비 = 펀QA준비(자료, 맵);
    if (typeof 준비 === 'string') throw new Error(준비);
    expect(await 준비.함수(() => ({ 못들어감: '로비' }))(null)).toEqual({ 못들어감: '로비' });
    expect(준비.남기기()).toBeNull();
    expect(existsSync(기록파일(자료, 맵))).toBe(false);
    expect(실제읽기(자료, 맵, 6)).toMatchObject({ result: 'none', why: '플레이 기록이 없습니다(게임에 들어가기 전에 세션이 끝났습니다)' });
    expect(펀QA준비(자료, 'stage:없음')).toContain('따라갈 파일이 없다');
  });
});

describe('2P 이상 칸 — 다른 캐릭터가 중단된 이유를 이유에 덧붙인다 (LEFT-F1-98)', () => {
  const 키 = `${맵}@2P`;
  const 자료2P = (n = 2, 칸키 = 키): string => {
    const 자료 = 자료만들기();
    const m = 모델로(기본({ 자리후보: [[5, 1], [3, 1], [7, 1]].slice(0, n) }));
    const 작전 = { 종류: '가', 걷기속도: 1, 정책: m.정책들[0]! };
    mkdirSync(dirname(따라갈파일(자료, 칸키)), { recursive: true });
    writeFileSync(따라갈파일(자료, 칸키), JSON.stringify(Array.from({ length: n }, (_, k) => 캐릭터따라갈(m, Array.from({ length: n }, () => 작전), k))));
    return 자료;
  };
  const 기록 = (자료: string, 첫: object, 동료: object[], 덧: object = {}): void => {
    writeFileSync(기록파일(자료, 키), JSON.stringify({ 조각들: [{ 행동기록: [{}], 다시계산: [], 걸린초: 10, ...첫 }], hp: [9], 동료조각들: 동료.map((x) => [{ 행동기록: [{}], 다시계산: [], 걸린초: 10, ...x }]), ...덧 }));
  };
  const 나감 = (왜: string, 끝?: '짐'): object => ({ 나감: { 초: 9, 왜, 직전: {}, ...(끝 === undefined ? {} : { 끝 }) }, ...(끝 === undefined ? {} : { 끝 }) });
  const 같이 = '다른 캐릭터가 오류로 중단돼 같이 중단한다';
  const 행동들 = (...시작초들: number[]): object => ({ 시작때: 1000, 행동기록: 시작초들.map((시작초) => ({ 시작초 })) });
  const 짐 = { 끝: '짐' };
  const 실패글 = '1웨이브에서 실패했습니다(마지막으로 읽은 거점 HP 9)';

  it('다른 캐릭터가 멈춤으로 끝나고 첫 캐릭터가 졌으면 이유 뒤에 그 캐릭터 번호와 멈춤 글이 붙는다', () => {
    const 자료 = 자료2P();
    기록(자료, 짐, [{ 멈춤: '놓인 자리 어긋남' }]);
    expect(실제읽기(자료, 키, 6)).toMatchObject({ result: 'fail', why: `${실패글} · 2번 캐릭터 중단: 놓인 자리 어긋남` });
  });

  it('첫 캐릭터가 플레이를 이어 하지 못한 칸(none)에도 붙고, 혼자 판을 나간 캐릭터는 나감.왜 를 쓰며, 캐릭터 차례대로 잇는다', () => {
    const 자료 = 자료2P();
    기록(자료, { ...행동들(5, 40), 멈춤: '첫 캐릭터 멈춤' }, [{ 시작때: 1000, 나감: { 초: 9, 왜: '상태() 가 던짐: 2번 캐릭터를 못 찾음', 직전: {} } }, { 멈춤: '놓인 자리 어긋남' }]);
    expect(실제읽기(자료, 키, 6)).toMatchObject({ result: 'none', why: '1웨이브 도중 끊겼습니다: 첫 캐릭터 멈춤 · 2번 캐릭터 중단: 상태() 가 던짐: 2번 캐릭터를 못 찾음 · 3번 캐릭터 중단: 놓인 자리 어긋남' });
  });

  it('팀이 졌을 때 다른 캐릭터가 결과 화면 뒤에 판 밖을 읽어 나간 것은 중단으로 붙이지 않는다', () => {
    const 자료 = 자료2P();
    // 첫 캐릭터는 상태에서 짐을 읽고, 2번은 그 뒤 판 밖이 10초 이어져 나감으로 남는다(직전 거점 HP 가 남아 끝이 없다)
    기록(자료, { ...행동들(5, 50), 끝: '짐' }, [{ 시작때: 1000, 나감: { 초: 55, 왜: '판안 false', 직전: {} } }]);
    expect(실제읽기(자료, 키, 6).why).toBe(실패글);
    // 첫 캐릭터가 마지막 행동을 시작한 것이 2번이 판 밖을 처음 읽은 뒤 10초 안이면 같은 일이다
    기록(자료, { ...행동들(5, 39), 끝: '짐' }, [{ 시작때: 1000, 나감: { 초: 30, 왜: '판안 false', 직전: {} } }]);
    expect(실제읽기(자료, 키, 6).why).toBe(실패글);
  });

  it('같이 판을 나갔으면 나간 이유 글이 서로 달라도 붙이지 않는다', () => {
    const 자료 = 자료2P();
    기록(자료, { ...행동들(5, 50), ...나감('판안 false') }, [{ 시작때: 1000, 나감: { 초: 52, 왜: '판안 false · 손동작이 던짐: 패드 입력이 안 됨', 직전: {} } }]);
    expect(실제읽기(자료, 키, 6).why).toBe('1웨이브 도중 끊겼습니다: 판안 false');
  });

  it('다른 캐릭터가 혼자 판을 나간 뒤에도 첫 캐릭터가 10초 넘게 지나 행동을 시작했으면 붙인다. 시각은 캐릭터마다 자기 시계로 계산한다', () => {
    const 자료 = 자료2P();
    기록(자료, { ...행동들(5, 120), 끝: '짐' }, [{ 시작때: 1000, 나감: { 초: 30, 왜: '상태() 가 던짐: 2번 캐릭터를 못 찾음', 직전: {} } }]);
    expect(실제읽기(자료, 키, 6).why).toBe(`${실패글} · 2번 캐릭터 중단: 상태() 가 던짐: 2번 캐릭터를 못 찾음`);
    // 이어 한 조각은 초가 앞 조각에서 이어진다. 2번은 판에 들어간 지 30초(시각 42초)에 나갔고 첫 캐릭터는 시각 60초에 행동을 시작했다
    기록(자료, { 시작때: 10_000, 행동기록: [{ 시작초: 50 }], 끝: '짐' }, [{ 시작때: 12_000, 시작초: 100, 나감: { 초: 130, 왜: '지킬것 · 재화 · 자리를 못 읽음', 직전: {} } }]);
    expect(실제읽기(자료, 키, 6).why).toBe(`${실패글} · 2번 캐릭터 중단: 지킬것 · 재화 · 자리를 못 읽음`);
  });

  it('다른 캐릭터에 멈춤과 나감이 같이 있으면 멈춤 글을 붙인다', () => {
    const 자료 = 자료2P();
    기록(자료, { ...행동들(5, 50), 끝: '짐' }, [{ 시작때: 1000, 멈춤: '놓인 자리 어긋남', 나감: { 초: 55, 왜: '판안 false', 직전: {} } }]);
    expect(실제읽기(자료, 키, 6).why).toBe(`${실패글} · 2번 캐릭터 중단: 놓인 자리 어긋남`);
  });

  it('클리어한 칸은 다른 캐릭터가 중단돼도 이유가 null 이다', () => {
    const 자료 = 자료2P();
    기록(자료, { 끝: '이김' }, [{ 멈춤: '놓인 자리 어긋남' }]);
    expect(실제읽기(자료, 키, 6)).toMatchObject({ result: 'clear', why: null });
  });

  it('다른 캐릭터 중단이 없는 2P 칸의 이유는 그대로다. 같이 중단한 줄만 있으면 붙이지 않는다', () => {
    const 자료 = 자료2P();
    기록(자료, 짐, [{ 끝: '짐' }]);
    expect(실제읽기(자료, 키, 6).why).toBe(실패글);
    기록(자료, 짐, [{ 멈춤: '다른 캐릭터가 오류로 중단돼 같이 중단한다' }]);
    expect(실제읽기(자료, 키, 6).why).toBe(실패글);
    기록(자료, 짐, []);
    expect(실제읽기(자료, 키, 6).why).toBe(실패글);
    기록(자료, 나감(`상태() 가 던짐: ${같이}`), [{}, 나감(`상태() 가 던짐: ${같이} · 손동작이 던짐: ${같이}`)], { 동료중단: { 번호: 2, 왜: '패드 끊김' } });
    expect(실제읽기(자료, 키, 6).why).toBe(`1웨이브 도중 끊겼습니다: 상태() 가 던짐: ${같이} · 2번 캐릭터 중단: 패드 끊김`);
  });

  it('캐릭터들이 같은 판을 같이 나갔거나 다른 캐릭터도 짐으로 끝났으면 중단으로 붙이지 않는다', () => {
    const 자료 = 자료2P();
    기록(자료, 나감('판안 false'), [나감('판안 false'), 나감('판안 false')]);
    expect(실제읽기(자료, 키, 6).why).toBe('1웨이브 도중 끊겼습니다: 판안 false');
    기록(자료, 나감('판안 false', '짐'), [나감('판안 false', '짐'), 나감('지킬것 · 재화 · 자리를 못 읽음', '짐')]);
    expect(실제읽기(자료, 키, 6).why).toBe(실패글);
    기록(자료, 나감('판안 false'), [나감('판안 false'), { 멈춤: '놓인 자리 어긋남' }]);
    expect(실제읽기(자료, 키, 6).why).toBe('1웨이브 도중 끊겼습니다: 판안 false · 3번 캐릭터 중단: 놓인 자리 어긋남');
  });

  it('오류를 낸 캐릭터와 혼자 멈춘 캐릭터가 같이 있으면 캐릭터 번호 순서로 잇는다. 오류 글이 비었으면 붙이지 않는다', () => {
    const 자료 = 자료2P();
    기록(자료, 짐, [{}, { 멈춤: '놓인 자리 어긋남' }], { 동료중단: { 번호: 2, 왜: '패드 끊김' } });
    expect(실제읽기(자료, 키, 6).why).toBe(`${실패글} · 2번 캐릭터 중단: 패드 끊김 · 3번 캐릭터 중단: 놓인 자리 어긋남`);
    기록(자료, 짐, [{}], { 동료중단: { 번호: 2, 왜: '' } });
    expect(실제읽기(자료, 키, 6).why).toBe(실패글);
  });

  it('이유가 길어도 이유 상한(300자) 안이고, 그 결과를 실은 리포트는 검사를 통과한다. 글이 아닌 값은 무시한다', () => {
    const 자료 = 자료2P();
    기록(자료, 짐, [{ 멈춤: '길다'.repeat(300) }]);
    const 실제 = 실제읽기(자료, 키, 6);
    expect(실제.why!.length).toBeLessThanOrEqual(300);
    expect(실제.why!.startsWith(`${실패글} · 2번 캐릭터 중단: 길다`)).toBe(true);
    const r = 리포트만들기([결과], 설, [], 'TST', new Map<string, 시뮬실제>([[키, 실제]]));
    expect('리포트' in 리포트검사(r, 'TST')).toBe(true);
    기록(자료, 짐, [{ 멈춤: 7, 나감: { 초: 1, 왜: { 글: 1 }, 직전: {} } }, { 멈춤: '' }]);
    expect(실제읽기(자료, 키, 6).why).toBe(실패글);
  });

  it('다른 캐릭터가 오류를 던진 부르기는 오류를 낸 캐릭터 번호와 원래 오류가 이유에 남고, 같이 중단한다는 줄은 붙지 않는다', async () => {
    const 자료 = 자료2P();
    const 상태들 = (): Parameters<typeof 가짜판>[0] => [사이(0), 중(1, { 지킬것: 9 }), 사이(1, { 지킬것: 8 }), { ...사이(2, { 지킬것: 7 }), 끝: '이김' }];
    const 판들 = [가짜판(상태들()), 가짜판(상태들(), { 걷기: async () => { throw new Error('패드 끊김'); } })];
    const 준비 = 펀QA준비(자료, 키, 판들[0]!.덧);
    if (typeof 준비 === 'string') throw new Error(준비);
    await expect(준비.함수(() => 판들.map((p) => p.손))(null)).rejects.toThrow('패드 끊김');
    준비.남기기();
    const 실제 = 실제읽기(자료, 키, 6);
    expect(실제.result).toBe('none');
    expect(실제.why).toContain(' · 2번 캐릭터 중단: 패드 끊김');
    expect(실제.why!.split('같이 중단한다').length - 1).toBe(1);
    expect(실제.why!.length).toBeLessThanOrEqual(300);
  });

  it('3P 칸에서 2번 캐릭터가 오류를 던지면 2번의 원래 오류만 붙고, 같이 중단된 3번 캐릭터는 붙지 않는다', async () => {
    const 키3 = `${맵}@3P`;
    const 자료 = 자료2P(3, 키3);
    const 상태들 = (): Parameters<typeof 가짜판>[0] => [사이(0), 중(1, { 지킬것: 9 }), 사이(1, { 지킬것: 8 }), { ...사이(2, { 지킬것: 7 }), 끝: '이김' }];
    const 판들 = [가짜판(상태들()), 가짜판(상태들(), { 걷기: async () => { throw new Error('패드 끊김'); } }), 가짜판(상태들())];
    const 준비 = 펀QA준비(자료, 키3, 판들[0]!.덧);
    if (typeof 준비 === 'string') throw new Error(준비);
    await expect(준비.함수(() => 판들.map((p) => p.손))(null)).rejects.toThrow('패드 끊김');
    준비.남기기();
    expect(묶음읽기(자료, 키3)?.동료중단).toEqual({ 번호: 2, 왜: '패드 끊김' });
    const 실제 = 실제읽기(자료, 키3, 6);
    expect(실제.why).toContain(' · 2번 캐릭터 중단: 패드 끊김');
    expect(실제.why).not.toContain('3번 캐릭터');
  });

  it('첫 캐릭터가 오류를 던진 부르기는 지금처럼 이어 하기이고, 다른 캐릭터 오류로 남기지 않는다', async () => {
    const 자료 = 자료2P();
    const 상태들 = (): Parameters<typeof 가짜판>[0] => [사이(0), 중(1, { 지킬것: 9 }), 사이(1, { 지킬것: 8 }), { ...사이(2, { 지킬것: 7 }), 끝: '이김' }];
    const 판들 = [가짜판(상태들(), { 놓기: async () => { throw new Error('패드 끊김'); } }), 가짜판(상태들())];
    const 준비 = 펀QA준비(자료, 키, 판들[0]!.덧);
    if (typeof 준비 === 'string') throw new Error(준비);
    await expect(준비.함수(() => 판들.map((p) => p.손))(null)).rejects.toThrow('패드 끊김');
    expect(준비.남기기()).toBeUndefined();
    expect(묶음읽기(자료, 키)).not.toBeNull();
    expect(묶음읽기(자료, 키)?.동료중단).toBeUndefined();
    expect(typeof 펀QA준비(자료, 키)).toBe('object');
  });

  it('앞 부르기에서 다른 캐릭터가 오류를 냈어도 이어 한 부르기가 오류 없이 끝나면 그 오류는 이유에 붙지 않는다', async () => {
    const 자료 = 자료2P();
    writeFileSync(기록파일(자료, 키), JSON.stringify({ 조각들: [{ 행동기록: [{}], 다시계산: [], 걸린초: 1 }], hp: [9], 동료조각들: [[{ 행동기록: [{}], 다시계산: [] }]], 동료중단: { 번호: 2, 왜: '패드 끊김' } }));
    expect(실제읽기(자료, 키, 6).why).toContain(' · 2번 캐릭터 중단: 패드 끊김');
    const 상태들 = (): Parameters<typeof 가짜판>[0] => [중(1, { 지킬것: 9 }), { ...중(1, { 지킬것: 0 }), 끝: '짐' }];
    const 판들 = [가짜판(상태들()), 가짜판(상태들())];
    const 준비 = 펀QA준비(자료, 키, 판들[0]!.덧);
    if (typeof 준비 === 'string') throw new Error(준비);
    await 준비.함수(() => 판들.map((p) => p.손))(null);
    expect(준비.남기기()).toBe('짐');
    expect(묶음읽기(자료, 키)?.동료중단).toBeUndefined();
    expect(실제읽기(자료, 키, 6)).toMatchObject({ result: 'fail', why: '1웨이브에서 실패했습니다(마지막으로 읽은 거점 HP 0)' });
  });

  it('동료중단 필드가 없는 옛 기록 파일은 그대로 읽히고, 형태가 틀리면 기록 없음이다', () => {
    const 자료 = 자료2P();
    기록(자료, 짐, []);
    expect(묶음읽기(자료, 키)).not.toBeNull();
    for (const 동료중단 of [{ 번호: 'x', 왜: 1 }, { 번호: 1, 왜: '가' }, { 번호: 2.5, 왜: '가' }, { 번호: -1, 왜: '가' }]) {
      기록(자료, 짐, [], { 동료중단 });
      expect(묶음읽기(자료, 키)).toBeNull();
    }
  });
});

describe('끝 판정 · 기록 믿기 (끝 검사 지적)', () => {
  const 판자료 = (): string => {
    const 자료 = 자료만들기();
    const m = 모델로(기본());
    mkdirSync(dirname(따라갈파일(자료, 맵)), { recursive: true });
    writeFileSync(따라갈파일(자료, 맵), JSON.stringify({ 모델: m, 정책: m.정책들[0]!, 버금: [] }));
    return 자료;
  };
  const 기록쓰기 = (자료: string, 묶음: unknown): void => writeFileSync(기록파일(자료, 맵), JSON.stringify(묶음));

  it('판 나감 · 중단으로 끝난 맵은 다시 받지 않고 none 과 이유로 읽힌다 — 이어 하기로 알려 같은 명령을 되풀이하던 것', () => {
    const 자료 = 판자료();
    기록쓰기(자료, { 조각들: [{ 행동기록: [{}], 다시계산: [], 걸린초: 10, 나감: { 초: 9, 왜: '판 밖 10초', 직전: {} } }], hp: [9] });
    expect(펀QA준비(자료, 맵)).toBe(`${맵} 은 이미 끝까지 플레이했다(판 나감) — 칸마다 한 번이다`);
    expect(실제읽기(자료, 맵, 6)).toMatchObject({ result: 'none', why: '1웨이브 도중 끊겼습니다: 판 밖 10초' });
    기록쓰기(자료, { 조각들: [{ 행동기록: [{}], 다시계산: [], 걸린초: 10, 멈춤: '놓인 자리 어긋남' }], hp: [9] });
    expect(펀QA준비(자료, 맵)).toBe(`${맵} 은 이미 끝까지 플레이했다(중단: 놓인 자리 어긋남) — 칸마다 한 번이다`);
  });

  it('형태가 틀린 기록은 기록 없음으로, 작전 파일 해시가 다른 기록은 비교하지 않음으로 읽는다', () => {
    const 자료 = 판자료();
    기록쓰기(자료, { 조각들: [{ 행동기록: [], 다시계산: [], 끝: '이김', 걸린초: 'x' }], hp: [] });
    expect(실제읽기(자료, 맵, 6)).toMatchObject({ result: 'none', why: '플레이 기록이 없습니다(게임에 들어가기 전에 세션이 끝났습니다)' });
    기록쓰기(자료, { 조각들: [{ 행동기록: [{}], 다시계산: [], 끝: '이김', 걸린초: 5 }], hp: [9], 따라갈해시: 'a' });
    expect(실제읽기(자료, 맵, 1, 'b')).toMatchObject({ result: 'none', why: '플레이에 쓴 작전 파일이 시뮬이 쓴 것과 달라 비교하지 않았습니다' });
    expect(실제읽기(자료, 맵, 1, 'a')).toMatchObject({ result: 'clear', hp: [9] });
  });

  it('실제 플레이 세션은 사람이 멈췄으면 세션이 정상 끝났어도 멈춤으로 돌려주고, 그 밖의 끝은 정상 끝으로 둔다', async () => {
    const 결과 = (코드: number | null) => ({ 돌린것: { 코드, 시간초과: 코드 === null, 멈춤으로죽음: false } });
    let 멈춤 = true;
    const 세션 = 실제세션만들기({ 윈도우: true, PC: { 탐색: {} }, 도우미가져오기: () => undefined, 늘리기: () => () => undefined, 띄우기: async () => 결과(0), 멈췄나: () => 멈춤 });
    if (typeof 세션 === 'string') throw new Error(세션);
    expect(await 세션('글', 1000)).toEqual({ 띄움: { 돌린것: { 코드: 0, 시간초과: false, 멈춤으로죽음: true } }, 멈춤: true });
    멈춤 = false;
    const 마감 = 실제세션만들기({ 윈도우: true, PC: { 탐색: {} }, 도우미가져오기: () => undefined, 늘리기: () => () => undefined, 띄우기: async () => 결과(null), 멈췄나: () => 멈춤 });
    if (typeof 마감 === 'string') throw new Error(마감);
    expect(await 마감('글', 1000)).toEqual({ 띄움: { 돌린것: { 코드: 0, 시간초과: false, 멈춤으로죽음: false } }, 멈춤: false });
    expect(실제세션만들기({ 윈도우: false, PC: undefined, 도우미가져오기: () => undefined, 늘리기: () => () => undefined, 띄우기: async () => 결과(0), 멈췄나: () => false })).toBe('Windows PC 게임만 실제로 플레이합니다');
    expect(실제세션만들기({ 윈도우: true, PC: { 못읽음: '팜 꺼짐' }, 도우미가져오기: () => undefined, 늘리기: () => () => undefined, 띄우기: async () => 결과(0), 멈췄나: () => false })).toBe('PC 를 쓸 수 없어 플레이하지 못했습니다(팜 꺼짐)');
  });

  it('PC 세션이 실행되는 동안만 PC 할당 연장을 켜고, 세션이 오류로 끝나도 끈다', async () => {
    const 기록: string[] = [];
    const 늘리기 = () => (기록.push('켬'), () => void 기록.push('끔'));
    const 세션 = 실제세션만들기({ 윈도우: true, PC: { 탐색: {} }, 도우미가져오기: () => undefined, 늘리기, 띄우기: async () => (기록.push('세션'), { 돌린것: { 코드: 0, 시간초과: false, 멈춤으로죽음: false } }), 멈췄나: () => false });
    if (typeof 세션 === 'string') throw new Error(세션);
    await 세션('글', 1000);
    expect(기록).toEqual(['켬', '세션', '끔']);
    기록.length = 0;
    const 오류 = 실제세션만들기({ 윈도우: true, PC: { 탐색: {} }, 도우미가져오기: () => undefined, 늘리기, 띄우기: async () => { throw new Error('세션 오류'); }, 멈췄나: () => false });
    if (typeof 오류 === 'string') throw new Error(오류);
    await expect(오류('글', 1000)).rejects.toThrow('세션 오류');
    expect(기록).toEqual(['켬', '끔']);
  });
});

describe('리포트에 실제 플레이', () => {
  it('칸 키로 actual 을 싣고 주의 첫 문장이 실제로 플레이한 칸 수를 말한다. 플레이하지 못한 칸은 none 과 이유다', () => {
    const 진 = { result: 'fail' as const, reached: 0, hp: [0], sec: 30, why: '1웨이브에서 실패했습니다(마지막으로 읽은 거점 HP 0)' };
    const 깸 = { result: 'clear' as const, reached: 1, hp: [9], sec: 40, why: null };
    const r = 리포트만들기([결과], 설, [], 'TST', new Map<string, 시뮬실제>([[`${맵}@1P`, 진], [`${맵}@2P`, 깸]]));
    expect('리포트' in 리포트검사(r, 'TST')).toBe(true);
    expect(r.sim?.cells.find((c) => c.stage === `${맵}@1P`)?.actual).toEqual(진);
    expect(r.sim?.cells.find((c) => c.stage === `${맵}@2P`)?.actual).toMatchObject({ result: 'clear' });
    expect(r.caveat?.startsWith('시뮬이 클리어한 칸 2곳만 최선 작전으로 실제 한 번 플레이했고 그중 1곳을 클리어했습니다.')).toBe(true);
    const 못한 = 리포트만들기([결과], 설, [], 'TST', new Map([[`${맵}@1P`, 못함('Windows PC 게임만 실제로 플레이합니다')]]));
    expect(못한.sim?.cells[0]?.actual).toMatchObject({ result: 'none', why: 'Windows PC 게임만 실제로 플레이합니다' });
    expect(못한.caveat?.startsWith('시뮬레이션 결과이고 실제 플레이로 확인하지 않았습니다.')).toBe(true);
  });

  it('시뮬이 클리어하지 못한 칸도 플레이했으면 주의 첫 문장이 두 종류 칸을 나눠 말하고, 클리어하지 못한 칸은 예측과 같은 웨이브에서 실패한 수를 센다', () => {
    const 일P진: 맵결과 = { ...결과, 칸들: 결과.칸들.map((c) => ({ ...c, 최선: c.최선 === null || c.인원 !== 1 ? c.최선 : { ...c.최선, 이김: false, 웨이브: c.최선.웨이브.slice(0, -1) } })) };
    const 넘김 = 일P진.칸들.find((c) => c.인원 === 1)!.최선!.웨이브.length;
    const 같게진 = { result: 'fail' as const, reached: 넘김, hp: [...Array<number>(넘김).fill(9), 0], sec: 30, why: `${넘김 + 1}웨이브에서 실패했습니다(마지막으로 읽은 거점 HP 0)` };
    const 깸 = { result: 'clear' as const, reached: 6, hp: [9, 9, 9, 9, 9, 9], sec: 300, why: null };
    const r = 리포트만들기([일P진], 설, [], 'TST', new Map<string, 시뮬실제>([[`${맵}@1P`, 같게진], [`${맵}@2P`, 깸]]));
    expect('리포트' in 리포트검사(r, 'TST')).toBe(true);
    expect(r.sim?.cells.find((c) => c.stage === `${맵}@1P`)).toMatchObject({ reached: 넘김, actual: 같게진 });
    const 첫 = '시뮬이 클리어한 칸 1곳 · 클리어하지 못한 칸 1곳을 최선 작전으로 실제 한 번 플레이했습니다. 클리어한 칸은 1곳을 클리어했고, 클리어하지 못한 칸은 1곳이 예측과 같은 웨이브에서 실패했습니다. 나머지 칸은 시뮬레이션 결과이고 실제 플레이로 확인하지 않았습니다.';
    expect(r.caveat?.startsWith(첫)).toBe(true);
    const 더간 = 실제덧붙이기(r, new Map([[`${맵}@1P`, 깸]]));
    expect(더간.caveat?.startsWith('시뮬이 클리어한 칸 1곳 · 클리어하지 못한 칸 1곳을 최선 작전으로 실제 한 번 플레이했습니다. 클리어한 칸은 1곳을 클리어했고, 클리어하지 못한 칸은 0곳이 예측과 같은 웨이브에서 실패했습니다.')).toBe(true);
    expect(더간.caveat?.split('나머지 칸은').length).toBe(2);
    const 진만 = 리포트만들기([일P진], 설, [], 'TST', new Map<string, 시뮬실제>([[`${맵}@1P`, 같게진]]));
    expect(진만.caveat?.startsWith('시뮬이 클리어하지 못한 칸 1곳만 최선 작전으로 실제 한 번 플레이했고 그중 1곳이 예측과 같은 웨이브에서 실패했습니다. 나머지 칸은')).toBe(true);
  });

  it('실제 플레이만 한 측정은 원래 리포트의 그 칸만 갈아 끼우고 주의 첫 문장을 다시 쓴다. 뒤 문장(시뮬 횟수 · 가정)은 남는다', () => {
    const 원래 = 리포트만들기([결과], 설, [], 'TST', new Map([[`${맵}@1P`, 못함('PC 를 쓸 수 없어 플레이하지 못했습니다')]]));
    const 뒤 = 원래.caveat!.slice('시뮬레이션 결과이고 실제 플레이로 확인하지 않았습니다. '.length);
    const 깸 = { result: 'clear' as const, reached: 6, hp: [9, 9, 9, 9, 9, 9], sec: 300, why: null };
    const r = 실제덧붙이기(원래, new Map([[`${맵}@1P`, 깸]]));
    expect('리포트' in 리포트검사(r, 'TST')).toBe(true);
    expect(r.sim?.cells.find((c) => c.stage === `${맵}@1P`)?.actual).toEqual(깸);
    expect(r.sim?.cells.find((c) => c.stage === `${맵}@2P`)).toEqual(원래.sim?.cells.find((c) => c.stage === `${맵}@2P`));
    expect(r.caveat).toBe(`시뮬이 클리어한 칸 1곳만 최선 작전으로 실제 한 번 플레이했고 그중 1곳을 클리어했습니다. 나머지 칸은 시뮬레이션 결과이고 실제 플레이로 확인하지 않았습니다. ${뒤}`);
    expect(실제덧붙이기({ ...원래, sim: undefined }, new Map([[`${맵}@1P`, 깸]])).sim).toBeUndefined();
    const 둘 = 실제덧붙이기(r, new Map([[`${맵}@2P`, 깸]]));
    expect(둘.sim?.cells.find((c) => c.stage === `${맵}@2P`)?.actual).toEqual(깸);
    expect(둘.caveat?.startsWith('시뮬이 클리어한 칸 2곳만')).toBe(true);
    // 다시 플레이가 PC 를 못 써 none 으로 끝나도 앞에 플레이한 결과는 남는다
    const 못함다시 = 실제덧붙이기(r, new Map([[`${맵}@1P`, 못함('PC 를 쓸 수 없어 플레이하지 못했습니다')]]));
    expect(못함다시.sim?.cells.find((c) => c.stage === `${맵}@1P`)?.actual).toEqual(깸);
  });
});
