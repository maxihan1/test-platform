// fun QA 규칙 확인 측정의 watch 기록 — 지켜볼것 읽기 · PC 시계를 서버 시계로 옮기기 · 모으기 간격 · 걸지 못할 때 · 가짜 판의 상태들에 변경 줄이 남는다 (결정 51)
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

import { afterAll, describe, expect, it } from 'vitest';

import type { 따라갈 } from '@platform/kit/gameplay';

import { 가짜판, 기본, 모델로, 사이, 중 } from '../packages/kit/src/gameplay/followFake.js';
import { 따라갈파일, 묶음읽기, 펀QA준비 } from './authoring-funqa-real.js';
import { 모으기간격ms, 변경기록, 지켜보기, 지켜볼것읽기 } from './authoring-funqa-watch.js';
import { 맵, 자료만들기, 자료지우기 } from './authoring-funqa.fixture.js';

afterAll(자료지우기);

const 거점 = ['/Base', 'Base.HP.Value'] as const;
const 적 = ["//*[@name='Spawner']", 'Spawner.Count.Value'] as const;
interface 변경줄 { seq: number; pc: number; target?: string; prop: string; value: number }

/** 가짜 게임 — watch 는 지금 값을 주고, changes 는 since 뒤 변경과 마지막 번호를 준다(occurredAt 은 PC 시계). 밀림이면 since 가 있는 부르기가 kit 처럼 던진다 */
function 가짜게임(변경들: 변경줄[], 처음값: Record<string, number> = {}, 밀림 = { 켬: false }) {
  const 부름 = { watch: [] as string[], changes: 0 };
  return {
    부름,
    game: {
      watch: async (주소: string, 칸: string) => (부름.watch.push(`${주소} ${칸}`), 처음값[칸] ?? 0),
      changes: async (since = 0) => {
        부름.changes += 1;
        if (since > 0 && 밀림.켬) throw new Error(`값 변경 기록이 500줄을 넘겨 ${since}번 뒤 3줄이 밀렸습니다`);
        return {
          last: Math.max(0, ...변경들.map((c) => c.seq)),
          changes: 변경들.filter((c) => c.seq > since).map((c) => ({ seq: c.seq, occurredAt: new Date(c.pc).toISOString(), ...(c.target === undefined ? {} : { target: c.target }), prop: c.prop, value: c.value })),
        };
      },
    },
  };
}

describe('지켜볼것 읽기', () => {
  it('지킬것은 꼭 있어야 하고 남은적은 없어도 된다. 형태가 틀리면 null 이라 지금처럼 상태를 읽을 때만 남긴다', () => {
    expect(지켜볼것읽기({ 지켜볼것: { 지킬것: 거점, 남은적: 적 } })).toEqual({ 지킬것: 거점, 남은적: 적 });
    expect(지켜볼것읽기({ 지켜볼것: { 지킬것: 거점 } })).toEqual({ 지킬것: 거점 });
    expect(지켜볼것읽기({})).toBeNull();
    expect(지켜볼것읽기({ 지켜볼것: { 남은적: 적 } })).toBeNull();
    expect(지켜볼것읽기({ 지켜볼것: { 지킬것: ['/Base'] } })).toBeNull();
    expect(지켜볼것읽기({ 지켜볼것: { 지킬것: ['', 'Base.HP.Value'] } })).toBeNull();
  });
});

describe('변경 기록 — PC 시계를 서버 시계로', () => {
  it('변경 시각은 모은 때와 PC 시각 차이 가운데 가장 작은 값으로 옮긴다 — 변경 직후에 모은 것이 있으면 앞 줄들도 그 시차로 다시 맞는다', async () => {
    // PC 시계가 서버보다 5초 앞선다. 실제 서버 시각: 거점 1200 · 적 1500 · 거점 3500
    const 변경들: 변경줄[] = [];
    const g = 가짜게임(변경들, { 'Base.HP.Value': 50, 'Spawner.Count.Value': 0 });
    let t = 1000;
    const r = await 변경기록(g.game, { 지킬것: 거점, 남은적: 적 }, () => t);
    if (typeof r === 'string') throw new Error(r);
    expect(g.부름.watch).toEqual(['/Base Base.HP.Value', "//*[@name='Spawner'] Spawner.Count.Value"]);
    변경들.push({ seq: 1, pc: 6200, target: '/Base', prop: 'Base.HP.Value', value: 40 }, { seq: 2, pc: 6500, target: 적[0], prop: 적[1], value: 3 });
    t = 2500;
    await r.모으기();
    // 이때까지는 2.5초에 모은 것뿐이라 적 변경(1500)이 모은 때(2500)로 어림된다
    expect(r.합치기([])).toEqual([[1000, 50, null], [1000, null, 0], [2200, 40, null], [2500, null, 3]]);
    변경들.push({ seq: 3, pc: 8500, target: '/Base', prop: 'Base.HP.Value', value: 30 });
    t = 3500;
    await r.모으기();
    expect(r.합치기([])).toEqual([[1000, 50, null], [1000, null, 0], [1200, 40, null], [1500, null, 3], [3500, 30, null]]);
  });

  it('모으기 간격 안에는 changes 를 다시 부르지 않고, 마지막 모으기는 간격과 상관없이 부른다. 다른 주소의 같은 칸 변경은 쓰지 않는다', async () => {
    const 변경들: 변경줄[] = [];
    const g = 가짜게임(변경들);
    let t = 0;
    const r = await 변경기록(g.game, { 지킬것: 거점 }, () => t);
    if (typeof r === 'string') throw new Error(r);
    변경들.push({ seq: 1, pc: 100, target: '/Other', prop: 'Base.HP.Value', value: 1 });
    t = 5000;
    await r.모으기();
    t += 모으기간격ms - 1;
    await r.모으기();
    expect(g.부름.changes).toBe(2);
    await r.모으기(true);
    expect(g.부름.changes).toBe(3);
    expect(r.합치기([])).toEqual([[0, 0, null]]);
  });

  it('watch 가 없거나 걸지 못하면 이유 글이다. changes 가 틀리면 플레이는 잇고 끝에 그 이유를 한 번 알린다', async () => {
    expect(await 변경기록({}, { 지킬것: 거점 })).toBe('이 게임 연결에는 watch · changes 가 없다');
    expect(await 변경기록({ watch: async () => { throw new Error('칸이 없습니다'); }, changes: async () => ({ changes: [] }) }, { 지킬것: 거점 })).toBe('watch 를 걸지 못했다: 칸이 없습니다');
    const r = await 변경기록({ watch: async () => 7, changes: async (since = 0) => { if (since > 0) throw new Error('연결 끊김'); return { changes: [], last: 5 }; } }, { 지킬것: 거점 });
    if (typeof r === 'string') throw new Error(r);
    const 알림들: string[] = [];
    await r.모으기(true);
    await r.끝((글) => 알림들.push(글));
    expect(알림들).toEqual(['changes 를 읽지 못했다: 연결 끊김']);
  });

  it('게임 입장 함수가 지켜볼것을 주지 않아도 상태를 읽을 때만 남긴다고 알린다', async () => {
    const 알림들: string[] = [];
    expect(await 지켜보기(가짜게임([]).game, {}, (글) => 알림들.push(글))).toBeNull();
    expect(알림들).toEqual(['watch 없이 상태를 읽을 때만 남긴다: 게임 입장 함수가 지켜볼것(거점 HP · 남은 적 경로)을 주지 않았다(지침 funqa-play.md "규칙 확인 측정")']);
  });
});

describe('변경 기록 — 앞 기록 · 밀림 · 읽은 줄과 합치기', () => {
  it('같은 게임에서 앞 맵이 같은 경로에 남긴 변경은 모으지 않고 watch 를 건 뒤 변경만 모은다', async () => {
    const 변경들: 변경줄[] = [
      { seq: 7, pc: 100, target: 적[0], prop: 적[1], value: 3 },
      { seq: 8, pc: 200, target: 적[0], prop: 적[1], value: 0 },
    ];
    const g = 가짜게임(변경들);
    let t = 1000;
    const r = await 변경기록(g.game, { 지킬것: 거점, 남은적: 적 }, () => t);
    if (typeof r === 'string') throw new Error(r);
    변경들.push({ seq: 9, pc: 1500, target: 적[0], prop: 적[1], value: 5 });
    t = 1500;
    await r.모으기();
    expect(r.합치기([])).toEqual([[1000, 0, null], [1000, null, 0], [1500, null, 5]]);
  });

  it('500줄을 넘겨 밀려 던지면 번호 없이 남은 줄을 받아 이어 모으고, 끝에 한 번 알린다', async () => {
    const 변경들: 변경줄[] = [];
    const 밀림 = { 켬: false };
    const g = 가짜게임(변경들, {}, 밀림);
    let t = 0;
    const r = await 변경기록(g.game, { 지킬것: 거점 }, () => t);
    if (typeof r === 'string') throw new Error(r);
    변경들.push({ seq: 1, pc: 500, target: 거점[0], prop: 거점[1], value: 9 });
    t = 1000;
    await r.모으기();
    밀림.켬 = true;
    변경들.push({ seq: 600, pc: 1500, target: 거점[0], prop: 거점[1], value: 7 });
    t = 2000;
    await r.모으기();
    변경들.push({ seq: 601, pc: 2500, target: 거점[0], prop: 거점[1], value: 6 });
    t = 3000;
    await r.모으기();
    const 알림들: string[] = [];
    await r.끝((글) => 알림들.push(글));
    expect(r.합치기([]).map(([, hp]) => hp)).toEqual([0, 9, 7, 6]);
    expect(알림들).toEqual(['changes 를 읽지 못했다: 값 변경 기록이 500줄을 넘겨 1번 뒤 3줄이 밀렸습니다']);
  });

  it('합치기 — watch 로 변경을 받은 칸은 읽은 값을 빼고, 받지 못한 칸은 읽은 값을 남긴다. 모으기가 틀렸으면 둘 다 남긴다', async () => {
    const 변경들: 변경줄[] = [];
    const g = 가짜게임(변경들, { 'Base.HP.Value': 100 });
    let t = 0;
    const r = await 변경기록(g.game, { 지킬것: 거점, 남은적: 적 }, () => t);
    if (typeof r === 'string') throw new Error(r);
    변경들.push({ seq: 1, pc: 10000, target: 거점[0], prop: 거점[1], value: 80 }, { seq: 2, pc: 10400, target: 거점[0], prop: 거점[1], value: 70 });
    t = 10500;
    await r.모으기();
    expect(r.합치기([[10450, 70, 4]])).toEqual([[0, 100, null], [0, null, 0], [10100, 80, null], [10450, null, 4], [10500, 70, null]]);

    const 틀림 = await 변경기록({ watch: async () => 100, changes: async (since = 0) => { if (since > 0) throw new Error('연결 끊김'); return { changes: [], last: 0 }; } }, { 지킬것: 거점 }, () => 0);
    if (typeof 틀림 === 'string') throw new Error(틀림);
    await 틀림.모으기(true);
    expect(틀림.합치기([[50, 90, 2]])).toEqual([[0, 100, null], [50, 90, 2]]);
  });
});

describe('조작 도우미 --funqa-check — 가짜 판에서 watch 변경이 상태들에 남는다', () => {
  it('판 함수가 지켜볼것을 주면 두 경로에 watch 를 걸고, 변경된 칸만 값이 있는 줄이 상태를 읽은 줄과 같이 남는다', async () => {
    const 자료 = 자료만들기();
    const m = 모델로(기본());
    const 갈: 따라갈 = { 모델: m, 정책: m.정책들[0]!, 버금: [] };
    mkdirSync(dirname(따라갈파일(자료, 맵, '확인')), { recursive: true });
    writeFileSync(따라갈파일(자료, 맵, '확인'), JSON.stringify(갈));
    const 판 = 가짜판([사이(0), 중(1, { 지킬것: 9 }), { ...사이(1, { 지킬것: 8 }), 끝: '이김' }]);
    const 변경들: 변경줄[] = [];
    const g = 가짜게임(변경들, { 'Base.HP.Value': 10 });
    const 걸기 = g.game.watch;
    g.game.watch = async (주소, 칸) => {
      const v = await 걸기(주소, 칸);
      if (칸 === 적[1]) 변경들.push({ seq: 1, pc: Date.now(), target: 적[0], prop: 적[1], value: 4 });
      return v;
    };
    const 준비 = 펀QA준비(자료, 맵, 판.덧, '확인');
    if (typeof 준비 === 'string') throw new Error(준비);
    await 준비.함수(() => ({ ...판.손, 지켜볼것: { 지킬것: 거점, 남은적: 적 } }))(g.game);
    expect(준비.남기기()).toBe('이김');
    expect(g.부름.watch).toHaveLength(2);
    const 상태들 = 묶음읽기(자료, 맵, '확인')!.상태들!;
    expect(상태들.some(([, hp, n]) => hp === null && n === 4)).toBe(true);
    expect(상태들.some(([, hp, n]) => hp === 10 && n === null)).toBe(true);
    expect(상태들.some(([, hp]) => hp === 9)).toBe(true);
  });
});
