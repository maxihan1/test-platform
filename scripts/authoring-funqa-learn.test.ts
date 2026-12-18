// fun QA 게임 규칙 배우기 — 규칙 목록 검사 · 측정 기록 읽기 · 도우미 실력 · 엔진 싱크 · 리포트 learn (도메인/게임-플레이 "게임 규칙 배우기" · 결정 48)
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { afterAll, describe, expect, it } from 'vitest';

import { 기본세계글, 돌리기 } from '@platform/kit/gameplay';

import { 리포트검사 } from '../apps/admin/src/authoring/funQa.js';
import { 작전검사, 작전바이트상한 } from '../apps/admin/src/authoring/funQaPlan.js';
import { 선택파일, 설계파일 } from './authoring-funqa-design.js';
import { 규칙확인, 되묻는글 } from './authoring-funqa-learn-flow.js';
import { 기록들싱크, 쥔재화, 재현재화, 엔진싱크, HP싱크 } from './authoring-funqa-engine-sync.js';
import { type 측정기록, 규칙걸림, 규칙파일, 배움만들기, 손줄들, 손파일, 싱크재기, 측정기록읽기, 측정작전만들기, 측정작전쓰기, 측정파일, 측정폴더 } from './authoring-funqa-learn.js';
import { 기록파일, 따라갈파일, 실제프롬프트, 작전칸들 } from './authoring-funqa-real.js';
import type { 흐름손 } from './authoring-funqa.js';
import { 리포트만들기 } from './authoring-funqa-report.js';
import { 맵시뮬, 틀만들기 } from './authoring-funqa-sim.js';
import { 맵, 설계본, 자료만들기, 자료지우기 } from './authoring-funqa.fixture.js';

afterAll(자료지우기);

const 고른 = { maps: [맵], players: [1] };
const 규칙쓰기 = (자료: string, 줄들: unknown): void => writeFileSync(규칙파일(자료), JSON.stringify(줄들));
const 줄 = (덧: Record<string, unknown> = {}) => ({ 맵, 내용: '웨이브 사이 쉬는 시간은 10초다', 근거: 'game-calc/m.json#웨이브', 상태: 'assumed', ...덧 });

describe('규칙 목록 검사', () => {
  it('고른 맵마다 그 맵 줄이 있고 상태가 assumed 인 목록은 통과한다. 모든 맵 공통 줄(맵 null)도 받는다', () => {
    const d = 자료만들기();
    규칙쓰기(d, [줄(), 줄({ 맵: null, 내용: '거점에 닿은 적은 사라진다' })]);
    expect(규칙걸림(d, 고른, ['가'])).toEqual([]);
  });

  it('파일이 없거나, 고른 맵이 아닌 맵 · 빈 근거 · measured 상태 · 맵 줄 없음을 짚는다', () => {
    const d = 자료만들기();
    expect(규칙걸림(d, 고른, ['가'])[0]).toContain('가 없거나 목록이 아니다');
    규칙쓰기(d, [줄({ 맵: 'stage:없음' }), 줄({ 맵: null, 근거: '' }), 줄({ 맵: null, 상태: 'measured' })]);
    const 틀림 = 규칙걸림(d, 고른, ['가']);
    expect(틀림).toEqual([
      expect.stringContaining('규칙 1번: 맵 은 고른 맵 키'),
      expect.stringContaining('규칙 2번: 내용 · 근거'),
      expect.stringContaining('규칙 3번: 상태 는 code'),
      expect.stringContaining(`맵 ${맵}: 그 맵 규칙이 한 줄도 없다`),
    ]);
  });

  it('캐릭터가 둘 이상이면 캐릭터마다 이름이 든 규칙 줄이 있어야 한다(#16831 보보의 특수 능력인 공격 보너스가 규칙 목록에 없었다)', () => {
    const d = 자료만들기();
    규칙쓰기(d, [줄(), 줄({ 맵: null, 내용: '루미는 7칸 안 식물 피해를 1.2배로 한다' })]);
    expect(규칙걸림(d, 고른, ['루미', '보보'])).toEqual([expect.stringContaining('캐릭터 보보: 그 캐릭터 규칙이 한 줄도 없다')]);
    expect(규칙걸림(d, 고른, ['보보'])).toEqual([]);
  });

  it('상태 code 는 근거가 게임 코드 글에 실제로 있는 메서드일 때만 받는다 — 타입은 전체 이름 · 끝 이름 · 안쪽 타입 이름 다 된다', () => {
    const d = 자료만들기();
    mkdirSync(join(d, 'game-code'));
    writeFileSync(join(d, 'game-code', 'Game.Logic.txt'), '#### type Game.Logic.Spawner extends Object\nfields: Rest\n== method SpawnWave\n0: ret\n#### type Game.Logic.Spawner/<Run>d__3 extends Object\nfields: \n== method MoveNext\n== method Tick (몸 없음)\n');
    const 코드 = (근거: string) => 줄({ 근거, 상태: 'code' });
    규칙쓰기(d, [코드('게임 코드:Game.Logic:Game.Logic.Spawner::SpawnWave'), 코드('게임 코드:Game.Logic:Spawner::SpawnWave'), 코드('게임 코드:Game.Logic:Spawner/<Run>d__3::MoveNext'), 코드('게임 코드:Game.Logic:<Run>d__3::Tick')]);
    expect(규칙걸림(d, 고른, ['가'])).toEqual([]);
    규칙쓰기(d, [코드('빌드 데이터:WaveData#Interval'), 코드('게임 코드:Game.Logic:Spawner::Spawn'), 코드('게임 코드:Game.Logic:Monster::SpawnWave'), 코드('게임 코드:Other:Spawner::SpawnWave'), 코드('게임 코드:../x:Spawner::SpawnWave')]);
    expect(규칙걸림(d, 고른, ['가'])).toEqual([
      expect.stringContaining('규칙 1번: 상태 code 의 근거는 "게임 코드:<dll>:<타입>::<메서드>"'),
      expect.stringContaining('규칙 2번: 게임 코드 Game.Logic.txt 에 Spawner::Spawn 이 없다'),
      expect.stringContaining('규칙 3번: 게임 코드 Game.Logic.txt 에 Monster::SpawnWave 이 없다'),
      expect.stringContaining('규칙 4번: 게임 코드 Other.txt 가 없다'),
      expect.stringContaining('규칙 5번: 상태 code 의 근거는'),
    ]);
  });
});

describe('측정 작전', () => {
  it('맵마다 첫 캐릭터 1P 작전을 두 개 만든다. 두 번째는 키 끝에 #2 가 붙고 씨앗이 달라 작전이 다르다. 같은 자료면 같은 작전이다', () => {
    const d = 자료만들기();
    const 작전 = 측정작전만들기(d, 설계본(), 고른);
    expect(Object.keys(작전.maps)).toEqual([맵, `${맵}#2`]);
    expect(작전.maps[맵]).toMatchObject({ character: '가' });
    expect(작전.maps[`${맵}#2`]).toMatchObject({ character: '가' });
    expect(작전.maps[`${맵}#2`]!.follow).not.toEqual(작전.maps[맵]!.follow);
    expect(측정작전만들기(d, 설계본(), 고른)).toEqual(작전);
  });

  it('맵 키가 길어 두 번째 키가 작전 키 상한(100자)을 넘으면 그 맵은 한 번만 재고 측정 작전 전체는 검사를 통과한다 (끝 검사 지적)', () => {
    const d = 자료만들기();
    const 긴 = `stage:${'가'.repeat(93)}`;
    writeFileSync(join(d, 'game-calc', '긴.json'), JSON.stringify({ ...JSON.parse(readFileSync(join(d, 'game-calc', 'm.json'), 'utf8')), 곳: 긴 }));
    const 작전 = 측정작전만들기(d, 설계본({ 맵들: { [맵]: 'game-calc/m.json', [긴]: 'game-calc/긴.json' } }), { maps: [맵, 긴], players: [1] });
    expect(Object.keys(작전.maps)).toEqual([맵, 긴, `${맵}#2`]);
    expect(작전검사(작전, Infinity)).not.toBeNull();
  });

  it('측정 세션 글은 맵마다 두 번이라고 적고, 두 번째 키는 맵 이름 뒤에 몇 번째 측정인지 붙인다', () => {
    const d = 자료만들기();
    const 글 = 실제프롬프트('tst', d, 작전칸들(측정작전만들기(d, 설계본(), 고른)), [{ key: 맵, name: '첫 맵', level: null }], '확인');
    expect(글).toContain('맵마다 두 번');
    expect(글).toContain(`- ${맵}(첫 맵) · 캐릭터 가`);
    expect(글).toContain(`- ${맵}#2(첫 맵 2번째 측정) · 캐릭터 가`);
    expect(글).toContain('--funqa-check <목록의 키>');
  });
});

describe('측정 기록 읽기 · 도우미 실력', () => {
  const 묶음쓰기 = (자료: string, 묶음: unknown): void => {
    mkdirSync(dirname(기록파일(자료, 맵, '확인')), { recursive: true });
    writeFileSync(기록파일(자료, 맵, '확인'), JSON.stringify(묶음));
  };
  const 시작 = Date.parse('2026-12-12T00:00:00Z');

  it('조각을 이어 붙이고, 판 상태는 값이 바뀐 때만 변화 줄로 만든다. 칸 형태가 틀린 행동 줄은 뺀다', () => {
    const d = 자료만들기();
    묶음쓰기(d, {
      조각들: [
        { 행동기록: [{ 초: 1, 행동: '놓기', 도착초: 2, 끝초: 3, 됨: true }, { 초: 'x', 행동: '놓기' }], 다시계산: [], 시작때: 시작, 걸린초: 50 },
        { 행동기록: [{ 초: 60, 행동: '놓기', 도착초: 61, 끝초: 64, 됨: false }, { 초: 62, 행동: '이동' }], 다시계산: [], 시작초: 50, 걸린초: 30, 끝: '짐' },
      ],
      hp: [10, 0], 따라갈해시: 'h',
      상태들: [[0, 10, 0], [5, 10, 3], [20, 5, 2], [21, 5, 2], [70, 0, 1]],
    });
    const 실 = 측정기록읽기(d, 맵, 'h') as 측정기록;
    expect(실.기록).toMatchObject({ 끝: '짐', 시작때: 시작, 걸린초: 80 });
    expect(실.기록.행동기록.map((x) => x.초)).toEqual([1, 60, 62]);
    expect(실.변화.map((c) => [c.prop, c.value, c.before, (Date.parse(c.occurredAt) - 시작) / 1000])).toEqual([
      ['지킬것', 10, null, 0], ['남은적', 0, null, 0], ['남은적', 3, 0, 5], ['지킬것', 5, 10, 20], ['남은적', 2, 3, 20], ['지킬것', 0, 5, 70], ['남은적', 1, 2, 70],
    ]);
    expect(실.변화.map((c) => c.seq)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(손줄들([실])).toEqual([{ action: '놓기', tries: 2, ok: 1, sec: 1 }]);
  });

  it('watch 줄(변경된 칸만 값이 있고 나머지는 null)이 상태를 읽은 줄 사이에 섞여도 칸마다 값이 바뀐 때만 변화 줄이 된다', () => {
    const d = 자료만들기();
    묶음쓰기(d, {
      조각들: [{ 행동기록: [], 다시계산: [], 시작때: 시작, 걸린초: 30, 끝: '짐' }], hp: [0], 따라갈해시: 'h',
      상태들: [[0, 10, 0], [3.2, null, 4], [7.5, 8, null], [9, 8, 4], [12.1, 6, null], [12.1, null, 3]],
    });
    const 실 = 측정기록읽기(d, 맵, 'h') as 측정기록;
    expect(실.변화.map((c) => [c.prop, c.value, c.before, (Date.parse(c.occurredAt) - 시작) / 1000])).toEqual([
      ['지킬것', 10, null, 0], ['남은적', 0, null, 0], ['남은적', 4, 0, 3.2], ['지킬것', 8, 10, 7.5], ['지킬것', 6, 8, 12.1], ['남은적', 3, 4, 12.1],
    ]);
  });

  it('기록이 없거나 작전 파일 해시가 다르면 이유를 돌려준다', () => {
    const d = 자료만들기();
    expect(측정기록읽기(d, 맵, 'h')).toEqual({ 왜: '측정 기록이 없습니다(시간 상한 안에 이 맵을 측정하지 못했습니다)' });
    묶음쓰기(d, { 조각들: [{ 행동기록: [], 다시계산: [], 걸린초: 5 }], hp: [], 따라갈해시: 'h' });
    expect(측정기록읽기(d, 맵, 'g')).toEqual({ 왜: '측정에 쓴 작전 파일이 에이전트가 쓴 것과 달라 쓰지 않았습니다' });
  });
});

describe('엔진 싱크', () => {
  const d = 자료만들기();
  const m = 틀만들기(d, 설계본(), 맵).m;
  const 시뮬 = 돌리기({ ...m, 손: { 행동초: 0 }, 볼값연결: { ...m.볼값연결, 지킬것: '지킬것' } }, m.정책들[0] ?? [], undefined, []);
  const 웨1 = m.웨이브[0]!;
  const 첫출현 = (웨1.시작초 ?? 웨1.쉬는초) + Math.min(...웨1.출현.map((x) => x.처음초));
  const 끝 = 시뮬.예상.at(-1)!.초;
  /** 실제 시계가 밀림초만큼 늦게 시작한 측정 — HP 는 hp(시뮬 시각) 로 */
  const 기록 = (밀림초: number, hp: (t: number) => number): 측정기록 => {
    const 변화: 측정기록['변화'] = [{ seq: 0, prop: '남은적', value: 3, before: 0, occurredAt: new Date((첫출현 + 밀림초) * 1000).toISOString() }];
    let 앞: number | null = null;
    for (const t of 시뮬.예상.map((x) => x.초)) {
      const v = hp(t);
      if (v !== 앞) 변화.push({ seq: 0, prop: '지킬것', value: v, before: 앞, occurredAt: new Date((t + 밀림초) * 1000).toISOString() });
      앞 = v;
    }
    return { 시작: 0, 맵: { 이름: 맵 }, 기록: { 행동기록: [], 다시계산: [], 시작때: 0, 걸린초: 끝 + 밀림초 }, 알림들: [], 변화 };
  };
  const 시뮬HP = (t: number): number => 시뮬.예상.filter((x) => x.초 <= t).at(-1)?.값.지킬것 ?? m.지킬것.체력;

  it('시뮬과 같은 HP 흐름이면 시계가 밀려 있어도 첫 출현으로 맞춰 싱크 100% 다', () => {
    expect(엔진싱크(m, 기록(7, 시뮬HP))).toEqual({ 싱크: 1, 어긋남: '' });
  });

  it('재현은 받은 걷는 거리의 길로 걷는다 — 시뮬 · 실제 플레이가 격자 경로로 걸으니 재현도 같은 길 위 바닥 재화를 지나간다(#1472)', () => {
    const 걷기기록 = 기록(0, 시뮬HP);
    걷기기록.기록.행동기록 = [{ 초: 1, 행동: '이동', 대상: '지킬것', 자리: [12, 0], 시작초: 1, 도착초: 2, 끝초: 2 }];
    const 부른길: (readonly [number, number])[][] = [];
    type 점 = readonly [number, number];
    const 걷기 = Object.assign((a: 점, b: 점) => Math.hypot(a[0] - b[0], a[1] - b[1]), { 길: (a: 점, b: 점) => (부른길.push([a, b]), [] as 점[]) });
    엔진싱크(m, 걷기기록, undefined, 걷기);
    expect(부른길.map((x) => x[1])).toContainEqual([12, 0]);
  });

  it('HP 가 다르게 움직인 구간은 맞지 않은 점으로 세고 어긋난 구간 글과, 구간마다 첫 시각의 실제 HP · 시뮬 HP · 남은 적(어긋난 자리)을 단다 (결정 51)', () => {
    expect(시뮬.예상.some((x) => x.값.지킬것 !== m.지킬것.체력)).toBe(true);
    const r = 엔진싱크(m, 기록(0, () => m.지킬것.체력));
    if (!('싱크' in r)) throw new Error(r.왜);
    expect(r.싱크).toBeLessThan(0.95);
    expect(r.어긋남).toMatch(/^\d+(~\d+)?초/);
    const 첫 = r.어긋남.match(/^(\d+)/)![1];
    expect(r.자리!.split(' / ')[0]).toMatch(new RegExp(`^${첫}초\\(측정 ${첫}초\\) 웨이브 \\d+: 실제 HP ${m.지킬것.체력} · 시뮬 HP \\d+ · 남은 적 3$`));
    expect(r.자리!.split(' / ')).toHaveLength(r.어긋남.split(' · ').length);
  });

  it('재현이 먼저 지면 실제 측정이 끝날 때까지 재현 HP 를 0 으로 보고 비교한다 (끝 검사 지적)', () => {
    expect(시뮬.짐).toBeDefined();
    const 버팀 = 기록(0, 시뮬HP);
    버팀.기록.걸린초 = 300;
    const r = 엔진싱크(m, 버팀);
    if (!('싱크' in r)) throw new Error(r.왜);
    expect(r.싱크).toBeLessThan(0.5);
    expect(r.어긋남).toMatch(/^4[5-9]~295초$/);
  });

  it('첫 적이 나오기 전에 끝난 측정은 비교할 구간이 없다는 이유다', () => {
    const 짧은 = { ...기록(0, 시뮬HP), 기록: { 행동기록: [], 다시계산: [], 시작때: 0, 걸린초: 0 } };
    expect(엔진싱크(m, 짧은)).toEqual({ 왜: '비교할 구간이 없습니다(측정이 첫 적이 나오기 전에 끝났습니다)' });
  });

  it('기록 여럿은 비교한 점을 모아 맞은 비율을 낸다. 한 기록에서만 맞으면 그 사이 값이고 어긋난 구간은 기록마다 적는다 (LEFT-F1-90)', () => {
    const 맞음 = 기록(7, 시뮬HP);
    const 틀림 = 기록(0, () => m.지킬것.체력);
    const 하나 = 엔진싱크(m, 틀림);
    if (!('싱크' in 하나)) throw new Error(하나.왜);
    expect(기록들싱크(m, [틀림])).toEqual(하나);
    const 둘 = 기록들싱크(m, [맞음, 틀림]);
    if (!('싱크' in 둘)) throw new Error(둘.왜);
    expect(둘.싱크).toBeGreaterThan(하나.싱크);
    expect(둘.싱크).toBeLessThan(1);
    expect(둘.어긋남).toBe(`1번 기록 없음 / 2번 기록 ${하나.어긋남}`);
    expect(둘.자리).toBe(하나.자리!.split(' / ').map((x) => `2번 기록 ${x}`).join(' / '));
    const 짧은 = { ...맞음, 기록: { 행동기록: [], 다시계산: [], 시작때: 0, 걸린초: 0 } };
    expect(기록들싱크(m, [짧은, 맞음])).toEqual({ 싱크: 1, 어긋남: '1번 기록 비교 못 함(비교할 구간이 없습니다(측정이 첫 적이 나오기 전에 끝났습니다)) / 2번 기록 없음' });
    expect(기록들싱크(m, [짧은])).toEqual({ 왜: '비교할 구간이 없습니다(측정이 첫 적이 나오기 전에 끝났습니다)' });
  });
});

describe('쥔재화', () => {
  const 때 = (초: number): string => new Date(초 * 1000).toISOString();
  const 변화: 측정기록['변화'] = [
    { seq: 1, prop: 'P.MeatNum', value: 10, before: 3, occurredAt: 때(5) },
    { seq: 2, prop: 'P.MeatNum', value: 9, before: 10, occurredAt: 때(8) },
    { seq: 3, prop: 'P.MeatNum', value: 0, before: 1, occurredAt: 때(9) },
  ];
  it('행동 동안 재화가 처음 준 직전 값을 쓰고, 안 줄었으면 도착 전 마지막 값, 그것도 없으면 없다', () => {
    expect(쥔재화(변화, 0, 'MeatNum', { 초: 6, 행동: '키우기', 도착초: 9, 끝초: 10 })).toBe(10);
    expect(쥔재화(변화, 0, 'MeatNum', { 초: 5.5, 행동: '키우기', 도착초: 6, 끝초: 6.5 })).toBe(10);
    expect(쥔재화(변화, 0, 'MeatNum', { 초: 1, 행동: '놓기', 도착초: 2, 끝초: 3 })).toBeUndefined();
  });
});

describe('재현재화', () => {
  const 때 = (초: number): string => new Date(초 * 1000).toISOString();
  const 변화: 측정기록['변화'] = [
    { seq: 1, prop: 'P.MeatNum', value: 30, before: 20, occurredAt: 때(5) },
    { seq: 2, prop: 'P.MeatNum', value: 25, before: 30, occurredAt: 때(12) },
  ];
  it('재화를 쓰는 행동이면 쥔 재화를 싣고, 안 된 키우기는 그동안 재화가 안 줄었을 때만 닿지 않은 것으로 본다 (FQS-F4-02 굶어 사라진 식물 "이미 레벨 5")', () => {
    expect(재현재화(변화, 0, 'MeatNum', { 초: 6, 행동: '키우기', 됨: false, 도착초: 8, 끝초: 9 })).toEqual({ 재화: 30, 닿음: false });
    expect(재현재화(변화, 0, 'MeatNum', { 초: 10, 행동: '키우기', 됨: false, 도착초: 11, 끝초: 12 })).toEqual({ 재화: 30 });
    expect(재현재화(변화, 0, 'MeatNum', { 초: 6, 행동: '키우기', 됨: true, 도착초: 8, 끝초: 9 })).toEqual({ 재화: 30 });
    expect(재현재화(변화, 0, 'MeatNum', { 초: 6, 행동: '공격', 됨: false, 도착초: 8, 끝초: 9 })).toEqual({});
  });

  it('재화 변화가 하나도 없는 기록이면 안 된 키우기를 닿지 않은 것으로 보지 않는다 (code-review 지적 · 고기를 안 읽은 기록)', () => {
    expect(재현재화([], 0, 'MeatNum', { 초: 6, 행동: '키우기', 됨: false, 도착초: 8, 끝초: 9 })).toEqual({});
  });
});

describe('HP싱크', () => {
  it('첫 출현부터 5초마다 비교해 최대 체력 5% 를 넘게 다르면 틀린 점이다', () => {
    expect(HP싱크([[12, 45]], [[12, 47], [22, 40]], 50, 10, 30)).toEqual({ 싱크: 0.75, 틀린초: [25], 점: 4 });
  });
  it('시뮬이 먼저 지면 그 뒤도 0 으로 비교하고 끝 시각은 넣지 않는다', () => {
    expect(HP싱크([], [[3, 0]], 50, 0, 10)).toEqual({ 싱크: 0.5, 틀린초: [5], 점: 2 });
  });
  it('시뮬 값은 2초마다만 있어서 그 격자 시각에서 비교한다. 격자 사이에 실제가 먼저 줄어도 어긋나지 않는다 (FQS-F4-01 소심한 눈사람 2회차 61.5초)', () => {
    expect(HP싱크([[60, 20], [61.5, 16]], [[60, 20], [62, 15]], 50, 56.5, 62)).toEqual({ 싱크: 1, 틀린초: [], 점: 2 });
  });
  it('세계수가 빨리 깎일 때 앞뒤 1초 안의 실제 값이 시뮬과 5% 안이면 맞은 점이다. 2초 차이는 틀린 점이다 (FQS-F4-02 메리 크리스마스 043601 · 초당 5 씩 깎일 때 1초 어긋나 두 점이 틀렸다)', () => {
    const 실 = Array.from({ length: 11 }, (_, i) => [61 + i, 50 - 5 * (i + 1)] as const);
    expect(HP싱크(실, Array.from({ length: 6 }, (_, i) => [60 + 2 * i, Math.max(0, 45 - 10 * i)] as const), 50, 55, 75)).toEqual({ 싱크: 1, 틀린초: [], 점: 4 });
    expect(HP싱크(실, Array.from({ length: 6 }, (_, i) => [60 + 2 * i, 40 - 10 * i] as const), 50, 55, 75)).toEqual({ 싱크: 0.5, 틀린초: [60, 65], 점: 4 });
  });
  it('첫 출현 전에 끝났으면 비교할 점이 없다', () => {
    expect(HP싱크([], [], 50, 20, 20)).toBeNull();
  });
});

describe('리포트 learn', () => {
  it('싱크 95% 이상인 맵의 규칙만 measured 가 되고, 공통 규칙은 측정한 맵이 모두 95% 이상일 때만이다. 리포트 검사를 통과한다', () => {
    const d = 자료만들기();
    규칙쓰기(d, [줄(), 줄({ 맵: null, 내용: '공통' })]);
    const 맞음 = 배움만들기(d, 고른, new Map([[맵, { 싱크: 0.96, 어긋남: '' }]]), [{ action: '놓기', tries: 2, ok: 1, sec: 1 }]);
    expect(맞음.rules.map((r) => r.status)).toEqual(['measured', 'measured']);
    expect(맞음.maps).toEqual([{ map: 맵, sync: 0.96, why: null, refSync: null }]);
    const 모자람 = 배움만들기(d, 고른, new Map([[맵, { 싱크: 0.5, 어긋남: '10~20초' }]]), []);
    expect(모자람.rules.map((r) => r.status)).toEqual(['assumed', 'assumed']);
    const 못함 = 배움만들기(d, 고른, new Map([[맵, { 왜: '[측정]에서 실제 플레이를 꺼 규칙 확인 측정을 하지 않았습니다' }]]), []);
    expect(못함.maps).toEqual([{ map: 맵, sync: null, why: '[측정]에서 실제 플레이를 꺼 규칙 확인 측정을 하지 않았습니다', refSync: null }]);
    const r = 리포트만들기([맵시뮬(d, 설계본(), 맵, [1])], 설계본(), [], 'TST', new Map(), 맞음);
    expect('리포트' in 리포트검사(r, 'TST')).toBe(true);
    expect(r.sim?.learn).toEqual(맞음);
  });

  it('되묻는 글은 맵 · 싱크 · 어긋난 구간과 측정 기록 위치를 싣는다', () => {
    const 글 = 되묻는글('/자료', [`${맵} 50%(어긋난 구간 10~20초)`]);
    expect(글).toContain(`${맵} 50%(어긋난 구간 10~20초)`);
    expect(글).toContain('/자료/funqa-measure/');
    expect(글).toContain('측정 플레이는 다시 하지 않는다');
  });
});

describe('규칙 확인 단계', () => {
  const 준비 = (): string => {
    const d = 자료만들기();
    writeFileSync(설계파일(d), JSON.stringify(설계본()));
    writeFileSync(선택파일(d), JSON.stringify(고른));
    규칙쓰기(d, [줄()]);
    return d;
  };
  /** 측정 세션 대신 — 에이전트가 쓴 작전 파일로 플레이한 것처럼 거점 HP 가 끝까지 그대로인 기록을 남긴다 */
  const 손 = (d: string, 덧: Partial<흐름손<string>> = {}, 두번 = false) => {
    const 부름: string[] = [];
    const 글들: string[] = [];
    const 알림들: string[] = [];
    const o: 흐름손<string> = {
      통로: { 주소기지: '', 토큰: '', 번호: 1 }, 자료: d, 임시: d, 접두사: 'TST', params: {}, 자식: null, 비밀: [], 폴더: 'tst',
      실제세션: async (글, 마감ms) => {
        부름.push(`측정 ${마감ms}`);
        expect(글).toContain('--funqa-check');
        for (const 키 of 두번 ? [맵, `${맵}#2`] : [맵]) {
          const 따라갈해시 = createHash('sha256').update(readFileSync(따라갈파일(d, 키, '확인'), 'utf8')).digest('hex');
          writeFileSync(기록파일(d, 키, '확인'), JSON.stringify({ 조각들: [{ 행동기록: [{ 초: 1, 행동: '놓기', 도착초: 2, 끝초: 4, 됨: true }], 다시계산: [], 시작때: 0, 걸린초: 120 }], hp: [10], 따라갈해시, 상태들: [[0, 10, 0], [1, 10, 3], [119, 10, 0]] }));
        }
        return { 띄움: '측정', 멈춤: false };
      },
      파일가져오기: () => undefined, 빌드데이터꺼내기: async () => undefined,
      설계세션: async (글, 이어서) => { 부름.push(`설계 ${String(이어서)} ${글.includes('엔진 싱크가 95% 미만')}`); 글들.push(글); return '설계'; },
      그쳤나: () => false, 거두기: async () => true, 표지: async (이름) => { 부름.push(이름); }, 동안: (일) => 일(new AbortController().signal), 알린다: (글) => { 알림들.push(글); },
      ...덧,
    };
    return { o, 부름, 글들, 알림들 };
  };
  const 검사 = (d: string) => async (무엇: '설계' | '측정작전' | '싱크'): Promise<string[]> => (무엇 === '측정작전' ? 측정작전쓰기(d) : 무엇 === '싱크' ? 싱크재기(d) : []);

  it('측정 기록을 에이전트 폴더로 옮기고, 싱크가 95% 미만이면 설계 세션을 새 대화로 두 번까지 되묻는다. 되묻는 글에 어긋난 자리를 싣고, 그래도 미만인 맵은 시뮬레이션하지 않는다고 알린다 (결정 51)', async () => {
    const d = 준비();
    const { o, 부름, 글들, 알림들 } = 손(d);
    const r = await 규칙확인(o, 고른, [], 검사(d));
    if (!('배움' in r)) throw new Error(JSON.stringify(r));
    expect(부름).toEqual(['fun QA 규칙 확인', '측정 3600000', '설계 false true', '설계 false true']);
    expect(글들[0]).toMatch(/어긋난 자리 \d+초\(측정 \d+초\)[^:]*: 실제 HP \d+ · 시뮬 HP \d+ · 남은 적 \d+/);
    expect(글들[0]).toContain('2번 가운데 1번째 되묻기');
    expect(글들[1]).toContain('2번 가운데 2번째 되묻기');
    expect(알림들.filter((x) => x.includes('시뮬레이션 · 실제 플레이를 하지 않는 맵'))).toHaveLength(1);
    expect(r.띄움).toBe('설계');
    expect(r.배움.maps[0]!.sync).toBeLessThan(0.95);
    expect(r.배움.hand).toEqual([{ action: '놓기', tries: 1, ok: 1, sec: 2 }]);
    expect(r.배움.rules[0]!.status).toBe('assumed');
    expect(existsSync(측정파일(d, 맵))).toBe(true);
    expect(JSON.parse(readFileSync(손파일(d), 'utf8'))).toEqual({ 판들: [{ 맵, 행동들: [{ 초: 1, 행동: '놓기', 도착초: 2, 끝초: 4, 됨: true }], 첫여유초: 0 }] });
  });

  it('맵마다 두 번째 측정 기록도 에이전트 폴더로 옮겨 엔진 싱크 · 도우미 실력에 같이 쓴다. 두 번째를 못 하면 첫 번째 하나로 재고 앞 측정의 두 번째 기록 · 기록 묶음은 지운다 (LEFT-F1-90)', async () => {
    const d = 준비();
    const 둘 = await 규칙확인(손(d, {}, true).o, 고른, [], 검사(d));
    if (!('배움' in 둘)) throw new Error(JSON.stringify(둘));
    expect(existsSync(측정파일(d, 맵, 2))).toBe(true);
    expect(둘.배움.hand).toEqual([{ action: '놓기', tries: 2, ok: 2, sec: 2 }]);
    expect(둘.배움.maps[0]!.sync).toBeLessThan(0.95);
    const d2 = 준비();
    mkdirSync(join(d2, 측정폴더), { recursive: true });
    writeFileSync(측정파일(d2, 맵, 2), readFileSync(측정파일(d, 맵, 2), 'utf8'));
    mkdirSync(dirname(기록파일(d2, `${맵}#2`, '확인')), { recursive: true });
    writeFileSync(기록파일(d2, `${맵}#2`, '확인'), readFileSync(기록파일(d, `${맵}#2`, '확인'), 'utf8'));
    const 하나 = await 규칙확인(손(d2).o, 고른, [], 검사(d2));
    if (!('배움' in 하나)) throw new Error(JSON.stringify(하나));
    expect(existsSync(측정파일(d2, 맵, 2))).toBe(false);
    expect(하나.배움.hand).toEqual([{ action: '놓기', tries: 1, ok: 1, sec: 2 }]);
  });

  it('측정 작전이 서버로 보내는 작전 크기 상한을 넘어도 측정한다. 건너뛰면 이유를 작성 기록에도 남긴다(#16824 10맵 · 24초 만에 건너뜀)', async () => {
    const d = 자료만들기(`${기본세계글}\n/* ${'x'.repeat(작전바이트상한 + 50_000)} */`);
    writeFileSync(설계파일(d), JSON.stringify(설계본()));
    writeFileSync(선택파일(d), JSON.stringify(고른));
    규칙쓰기(d, [줄()]);
    const { o, 부름 } = 손(d);
    await 규칙확인(o, 고른, [], 검사(d));
    expect(부름).toContain('측정 3600000');
    const 알림: string[] = [];
    await 규칙확인(손(d, { params: { play: false }, 알린다: (글) => 알림.push(글) }).o, 고른, [], 검사(d));
    expect(알림).toEqual(['fun QA 규칙 확인 측정을 건너뛴다: [측정]에서 실제 플레이를 꺼 규칙 확인 측정을 하지 않았습니다']);
  });

  it('되물은 설계 세션이 설계를 망가뜨리면 되묻기 전 설계로 복원하고 앞 싱크로 시뮬레이션에 간다 (끝 검사 지적)', async () => {
    const d = 준비();
    const 앞규칙 = readFileSync(규칙파일(d), 'utf8');
    const { o } = 손(d, { 설계세션: async () => { writeFileSync(규칙파일(d), '[]'); return '설계'; } });
    const r = await 규칙확인(o, 고른, [], async (무엇) => (무엇 === '설계' ? 규칙걸림(d, 고른, ['가']) : 검사(d)(무엇)));
    if (!('배움' in r)) throw new Error(JSON.stringify(r));
    expect(readFileSync(규칙파일(d), 'utf8')).toBe(앞규칙);
    expect(r.배움.maps[0]!.sync).toBeLessThan(0.95);
    expect(r.배움.rules).toHaveLength(1);
  });

  it('측정에서 플레이를 껐거나 PC 를 못 쓰면 측정하지 않고 맵마다 이유를 남긴다. 사람이 측정을 중단하면 흐름을 그친다', async () => {
    const d = 준비();
    mkdirSync(join(d, 측정폴더), { recursive: true });
    writeFileSync(손파일(d), JSON.stringify({ 판들: [{ 맵, 행동들: [{ 초: 1, 행동: '놓기' }] }] }));
    const 끔 = await 규칙확인(손(d, { params: { play: false } }).o, 고른, [], 검사(d));
    expect(existsSync(손파일(d))).toBe(false);
    expect('배움' in 끔 && 끔.배움.maps).toEqual([{ map: 맵, sync: null, why: '[측정]에서 실제 플레이를 꺼 규칙 확인 측정을 하지 않았습니다', refSync: null }]);
    const PC없음 = await 규칙확인(손(d, { 실제세션: 'Windows PC 게임만 실제로 플레이합니다' }).o, 고른, [], 검사(d));
    expect('배움' in PC없음 && PC없음.배움.maps[0]!.why).toBe('Windows PC 게임만 실제로 플레이합니다');
    const 중단 = await 규칙확인(손(d, { 실제세션: async () => ({ 띄움: '측정', 멈춤: true }) }).o, 고른, [], 검사(d));
    expect(중단).toEqual({ 그침: '측정' });
  });
});
