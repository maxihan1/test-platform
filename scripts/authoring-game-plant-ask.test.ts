// 게임에 심기 묻기 — 미리보기를 자리후보로 옮겨 게임이 셈한 칸을 읽고, 끝나면 되돌리고, 게임이 도로 옮기면 답을 안 남긴다 · 맵 훑기의 열린 칸으로 심기 지도
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { 물을칸고르기, type 심기지도, 심기지도답, 심기지도읽기, 심기지도파일, 훑기파일 } from './authoring-game-nav-file.js';
import { 기다림ms, 답합치기, 심기묻기, 심기배율, 지도묻기 } from './authoring-game-plant-ask.js';

const 미리 = '/Player(Clone)/VisualRoot/Sniper_Level_1_Preview(Clone)';

// 가짜 게임 — 미리보기는 캐릭터 앞(로컬 0,0,1)에 붙어 있고, x 가 5 보다 크면 다리라 못 심는다. 되돌림이면 x 가 40 넘는 자리는 게임이 곧 캐릭터 앞으로 되돌린다.
// 간격을 주면 물리 고정 간격이 있는 엔진이다. 흘리기(쉰 ms)만큼 게임 시각이 배율대로 흐르고 물리는 간격마다 돈다. 얼음 자리에 미리보기가 있으면 시각이 안 흐른다(게임이 거기서 멈춘다).
// 배율0번째는 그 번째 옮김에서 게임이 스스로 배율을 0 으로 두는 것(히트스톱 · 일시정지)
const 가짜게임 = (덧: { 없음?: boolean; 되돌림?: boolean; 배속?: number; 옮김실패?: boolean; 간격?: number; 얼음?: (x: number) => boolean; 배율0번째?: number; 미리?: string; 배율모름?: boolean } = {}) => {
  const 부름: string[] = [];
  const 물은배율: number[] = [];
  let 자리 = [1, 0.5, 2];
  let 배율 = 덧.배속 ?? 1;
  let 간격 = 덧.간격;
  let 시각 = 0;
  let 옮김 = 0;
  const 정적 = (prop: string): number => {
    if (간격 === undefined) throw new Error('UnityEngine.Time 타입이 없습니다');
    return prop.endsWith('fixedDeltaTime') ? 간격 : Math.floor(시각 / 간격 + 1e-9) * 간격;
  };
  const game = {
    call: async (c: Record<string, unknown>) => {
      부름.push(`${String(c.cmd)} ${String(c.prop)} ${String(c.value ?? '')}`.trim());
      if (c.cmd === 'timescale-get') return { ok: true, timeScale: 배율 };
      if (c.cmd === 'set' && 덧.옮김실패 === true && c.prop === 'Transform.position') return { ok: false, error: '칸이 없습니다' };
      if (c.cmd === 'set') {
        const 새 = JSON.parse(String(c.value)) as number[];
        if (c.prop === 'Transform.position') {
          if ((옮김 += 1) === 덧.배율0번째) 배율 = 0;
          물은배율.push(배율);
        }
        if (c.prop === 'Transform.position' && !(덧.되돌림 === true && 새[0]! > 40)) 자리 = 새;
        return { ok: true };
      }
      const 값: Record<string, unknown> = { 'Transform.localPosition': [0, 0, 1], 'Transform.position': 자리, 'PlantPreview.IsPositionFree': 자리[0]! <= 5, 'PlantPreview.IsPlantable': 자리[2]! <= 10, 'Placer.CanPlace': 자리[0]! <= 5 };
      return { ok: true, value: 값[String(c.prop)] };
    },
    findAll: async () => (덧.없음 === true ? [] : [{ path: 덧.미리 ?? 미리 }]),
    timeScale: async () => (덧.배율모름 === true ? (undefined as unknown as number) : 배율),
    setTimeScale: async (s: number) => void (배율 = s),
    getStatic: async (prop: string) => 정적(prop),
    setStatic: async (prop: string, v: string) => (정적(prop), (간격 = Number(v))),
  };
  const 흘리기 = (ms: number): void => {
    if (덧.얼음?.(자리[0]!) !== true) 시각 += (ms / 1000) * 배율;
  };
  return { game: game as never, 부름, 물은배율, 배율: () => 배율, 간격: () => 간격, 흘리기 };
};
const 안쉼 = async (): Promise<void> => undefined;

describe('게임에 심기 묻기', () => {
  it('미리보기를 자리마다 옮겨 게임이 셈한 칸을 읽고, 높이는 그대로 · 끝나면 캐릭터 앞 처음 자리로 되돌린다', async () => {
    const { game, 부름 } = 가짜게임();
    const r = await 심기묻기(game, "//*[contains(@name,'_Preview(Clone)')]", 'PlantPreview.IsPositionFree', [[3, 4], [50, 31.5]], 안쉼);
    expect(r).toMatchObject({ 답: [{ 자리: [3, 4], 됨: true, 미리보기: 'Sniper_Level_1_Preview(Clone)' }, { 자리: [50, 31.5], 됨: false }] });
    expect(부름).toContain('set Transform.position [50,0.5,31.5]');
    expect(부름.at(-1)).toBe('set Transform.localPosition [0,0,1]');
  });

  it('켜진 미리보기가 없거나 시간 배율을 못 읽으면 안 묻고, 옮긴 미리보기를 게임이 도로 옮기면 그 자리 답은 안 남기고 앞 답만 돌려준다 · 되돌리기는 한다', async () => {
    expect(await 심기묻기(가짜게임({ 없음: true }).game, '//*', 'PlantPreview.IsPositionFree', [[3, 4]], 안쉼)).toMatchObject({ 답: [], 틀림: expect.stringContaining('심기 준비') });
    expect(await 심기묻기(가짜게임({ 배율모름: true }).game, '//*', 'PlantPreview.IsPositionFree', [[3, 4]], 안쉼)).toMatchObject({ 답: [], 틀림: expect.stringContaining('시간 배율을 못 읽었다') });
    const { game, 부름 } = 가짜게임({ 되돌림: true });
    const r = await 심기묻기(game, '//*', 'PlantPreview.IsPositionFree', [[3, 4], [50, 31.5]], 안쉼);
    expect(r).toMatchObject({ 답: [{ 자리: [3, 4], 됨: true }], 틀림: expect.stringContaining('도로 옮겼') });
    expect(r.답).toHaveLength(1);
    expect(부름.at(-1)).toBe('set Transform.localPosition [0,0,1]');
    expect(await 심기묻기(가짜게임({ 옮김실패: true }).game, '//*', 'PlantPreview.IsPositionFree', [[3, 4]], 안쉼)).toMatchObject({ 틀림: expect.stringContaining('칸이 없습니다') });
    expect(await 심기묻기(가짜게임().game, '//*', 'PlantPreview.Missing', [[3, 4]], 안쉼)).toMatchObject({ 틀림: expect.stringContaining('참거짓') });
  });

  it('배율 0 인 게임도 묻는 동안은 작은 배율로 두고 물리 간격도 같은 비율로 줄여 0.3초씩만 기다려 묻고, 마치면 배율 · 물리 간격을 부를 때 값으로 복원한다(LEFT-F1-18)', async () => {
    const g = 가짜게임({ 배속: 0, 간격: 0.02, 미리: '/Builder/Ghost' });
    const 쉰: number[] = [];
    const r = await 심기묻기(g.game, '//*', 'Placer.CanPlace', [[3, 4], [9, 4]], async (ms) => (쉰.push(ms), g.흘리기(ms)));
    expect(r).toEqual({ 답: [expect.objectContaining({ 자리: [3, 4], 됨: true, 미리보기: 'Ghost' }), expect.objectContaining({ 자리: [9, 4], 됨: false })], 모름: [], 바뀜: 0 });
    expect(g.물은배율).toEqual([심기배율, 심기배율]);
    expect(쉰).toEqual([기다림ms, 기다림ms]);
    expect(g.배율()).toBe(0);
    expect(g.간격()).toBe(0.02);
  });

  it('배율 1 에서 불러도 묻는 동안은 작은 배율이라 게임이 혼자 진행되지 않고, 물리 간격이 없는 엔진이면 FixedUpdate 가 배율만큼 드물어지니 세 번 ÷ 배율만큼 기다린다', async () => {
    const g = 가짜게임({ 미리: '/Builder/Ghost' });
    const 쉰: number[] = [];
    await 심기묻기(g.game, '//*', 'Placer.CanPlace', [[3, 4]], async (ms) => void 쉰.push(ms));
    expect(g.물은배율).toEqual([심기배율]);
    expect(쉰).toEqual([60 / 심기배율]);
    expect(g.배율()).toBe(1);
  });

  it('옮긴 뒤 물리가 세 번 돌지 않은 자리(게임이 시간을 멈춤)는 답을 남기지 않고 맨 뒤에 한 번 더 묻고, 그래도 안 돌면 모름이다 · 게임이 배율을 0 으로 두면 다시 두고 센다', async () => {
    const 멈춤 = 가짜게임({ 간격: 0.02, 배율0번째: 2, 미리: '/Builder/Ghost' });
    const a = await 심기묻기(멈춤.game, '//*', 'Placer.CanPlace', [[3, 4], [4, 4], [9, 4]], async (ms) => 멈춤.흘리기(ms));
    expect(a).toMatchObject({ 모름: [], 바뀜: 1 });
    expect(a.답.map((x) => x.자리)).toEqual([[3, 4], [4, 4], [9, 4]]);
    expect(멈춤.배율()).toBe(1);
    const 얼음 = 가짜게임({ 간격: 0.02, 얼음: (x) => x > 40, 미리: '/Builder/Ghost' });
    const b = await 심기묻기(얼음.game, '//*', 'Placer.CanPlace', [[3, 4], [50, 31.5], [9, 4]], async (ms) => 얼음.흘리기(ms));
    expect(b).toMatchObject({ 모름: [[50, 31.5]] });
    expect(b.답.map((x) => x.자리)).toEqual([[3, 4], [9, 4]]);
  });

  it('같은 자리를 두 번 주면 한 번만 묻는다(두 번 물으면 다시 묻기가 한 자리에 한 번만 돌아 둘째가 바로 모름이 된다)', async () => {
    const g = 가짜게임({ 미리: '/Builder/Ghost', 간격: 0.02 });
    const r = await 심기묻기(g.game, '//*', 'Placer.CanPlace', [[3, 4], [3, 4]], async (ms) => g.흘리기(ms));
    expect(r).toMatchObject({ 답: [{ 자리: [3, 4], 됨: true }], 모름: [] });
    expect(g.물은배율).toHaveLength(1);
  });

  it('같은 자리 · 같은 미리보기 답은 새 답으로 바꾸고, 다른 종류 미리보기 답은 둔다', () => {
    const 답 = (x: number, 됨: boolean, 미리보기: string) => ({ 자리: [x, 1] as const, 됨, 미리보기, 때: 'ㄱ' });
    expect(답합치기([답(1, true, '가'), 답(1, true, '나'), 답(2, true, '가')], [답(1, false, '가')])).toEqual([답(1, true, '나'), 답(2, true, '가'), 답(1, false, '가')]);
  });

  it('판정 칸을 쉼표로 여럿 주면 다 참일 때만 심을 수 있고, 그만이 참이 되면 거기서 멈추고 끊김을 단다', async () => {
    const r = await 심기묻기(가짜게임().game, '//*', 'PlantPreview.IsPositionFree, PlantPreview.IsPlantable', [[3, 4], [3, 20], [9, 4]], 안쉼);
    expect(r.답.map((a) => a.됨)).toEqual([true, false, false]);
    let 물음 = 0;
    const 끊긴 = await 심기묻기(가짜게임().game, '//*', 'PlantPreview.IsPositionFree', [[3, 4], [3, 5]], async () => { 물음 += 1; }, () => 물음 >= 1);
    expect(끊긴).toMatchObject({ 답: [{ 자리: [3, 4] }], 끊김: true });
  });
});

describe('심기 지도 — 맵 훑기의 열린 칸을 게임에 묻는다', () => {
  const 지울곳: string[] = [];
  afterEach(() => {
    for (const d of 지울곳.splice(0)) rmSync(d, { recursive: true, force: true });
  });
  const 곳 = 'stage:시험';
  const 자료만들기 = (열림: Array<[number, number]>): string => {
    const 자료 = mkdtempSync(join(tmpdir(), 'plant-map-'));
    지울곳.push(자료);
    mkdirSync(dirname(훑기파일(자료, 곳)), { recursive: true });
    writeFileSync(훑기파일(자료, 곳), JSON.stringify({ 곳, 칸크기: 1, 열림, 막힘: [], 끊김: false, 못심음: [], 캐릭터: '/Player', 때: 'ㄱ' }));
    return 자료;
  };

  it('열린 칸을 간격 × 간격 묶음마다 하나씩 고르고, 이미 물은 칸이 든 묶음은 건너뛴다', () => {
    expect(물을칸고르기([[0, 1], [0, 0], [1, 0], [2, 2], [3, 3], [5, 0]], 2, [[2, 3, true]])).toEqual([[0, 0], [5, 0]]);
    expect(물을칸고르기([[0, 0], [1, 1]], 1)).toEqual([[0, 0], [1, 1]]);
    expect(물을칸고르기([[0, 0], [1, 1], [2, 0]], 3)).toEqual([[1, 1]]);
  });

  it('칸 가운데로 미리보기를 옮겨 묻고 지도로 남기며, 끊긴 지도는 안 물은 묶음부터 잇는다 · 맵 훑기가 없으면 안 묻는다', async () => {
    const 빈 = mkdtempSync(join(tmpdir(), 'plant-map-'));
    지울곳.push(빈);
    expect(await 지도묻기(가짜게임().game, 빈, 곳, '//*', 'PlantPreview.IsPositionFree', 2, 60_000, 안쉼)).toMatchObject({ 지도: null, 틀림: expect.stringContaining('맵 훑기가 없다') });
    const 자료 = 자료만들기([[0, 0], [0, 1], [2, 0], [6, 0]]);
    const 앞: 심기지도 = { 곳, 칸크기: 1, 간격: 2, 미리보기: 'Sniper_Level_1_Preview(Clone)', 판정: 'PlantPreview.IsPositionFree', 칸들: [[0, 0, true]], 끊김: true, 때: 'ㄱ' };
    writeFileSync(심기지도파일(자료, 곳), JSON.stringify(앞));
    expect(await 지도묻기(가짜게임().game, 자료, 곳, '//*', 'PlantPreview.IsPositionFree', 2, -1, 안쉼)).toMatchObject({ 물음: 0, 지도: { 끊김: true, 칸들: [[0, 0, true]] } });
    const { game, 부름 } = 가짜게임();
    const r = await 지도묻기(game, 자료, 곳, '//*', 'PlantPreview.IsPositionFree', 2, 60_000, 안쉼);
    expect(r).toMatchObject({ 물음: 2, 지도: { 끊김: false, 칸들: [[0, 0, true], [2, 0, true], [6, 0, false]] } });
    expect(부름.filter((x) => x.startsWith('set Transform.position'))).toEqual(['set Transform.position [2.5,0.5,0.5]', 'set Transform.position [6.5,0.5,0.5]']);
    expect(심기지도읽기(자료, 곳)).toEqual(r.지도);
    // 맵 훑기가 늘어 안 물은 묶음이 생기면 그것만 잇는다
    writeFileSync(훑기파일(자료, 곳), JSON.stringify({ 곳, 칸크기: 1, 열림: [[0, 0], [0, 1], [2, 0], [6, 0], [8, 0]], 막힘: [], 끊김: false, 못심음: [], 캐릭터: '/Player', 때: 'ㄱ' }));
    expect(await 지도묻기(가짜게임().game, 자료, 곳, '//*', 'PlantPreview.IsPositionFree', 2, 60_000, 안쉼)).toMatchObject({ 물음: 1, 지도: { 끊김: false, 칸들: [[0, 0, true], [2, 0, true], [6, 0, false], [8, 0, false]] } });
    // 다 만든 지도를 다시 부르면 처음부터 새로 묻는다 — 빌드 · 맵이 바뀌었을 수 있다
    expect(await 지도묻기(가짜게임().game, 자료, 곳, '//*', 'PlantPreview.IsPositionFree', 2, 60_000, 안쉼)).toMatchObject({ 물음: 4 });
    // 끊긴 지도라도 판정 칸이 다르면 섞지 않고 처음부터 묻는다
    writeFileSync(심기지도파일(자료, 곳), JSON.stringify({ ...앞, 판정: 'PlantPreview.IsPlantable' }));
    expect(await 지도묻기(가짜게임().game, 자료, 곳, '//*', 'PlantPreview.IsPositionFree', 2, 60_000, 안쉼)).toMatchObject({ 물음: 4, 지도: { 판정: 'PlantPreview.IsPositionFree' } });
  });

  it('물리가 안 돌아 모름인 칸은 지도에 넣지 않고 끊김으로 남기며, 다시 부르면 그 칸만 묻는다', async () => {
    const 자료 = 자료만들기([[0, 0], [6, 0], [50, 0]]);
    const 얼음 = 가짜게임({ 간격: 0.02, 얼음: (x) => x > 40, 미리: '/Builder/Ghost' });
    const r = await 지도묻기(얼음.game, 자료, 곳, '//*', 'Placer.CanPlace', 2, 60_000, async (ms) => 얼음.흘리기(ms));
    expect(r).toMatchObject({ 물음: 2, 모름: 1, 지도: { 끊김: true, 칸들: [[0, 0, true], [6, 0, false]] } });
    const 다시 = 가짜게임({ 간격: 0.02, 미리: '/Builder/Ghost' });
    expect(await 지도묻기(다시.game, 자료, 곳, '//*', 'Placer.CanPlace', 2, 60_000, async (ms) => 다시.흘리기(ms))).toMatchObject({ 물음: 1, 지도: { 끊김: false, 칸들: [[0, 0, true], [6, 0, false], [50, 0, false]] } });
  });

  it('자리는 간격 칸 거리 안에서 가장 가까운 물은 칸의 답을 따르고, 그 안에 물은 칸이 없으면 모름이다', () => {
    const 지도: 심기지도 = { 곳, 칸크기: 1, 간격: 2, 미리보기: 'ㄱ', 판정: 'ㄴ', 칸들: [[5, 1, true], [8, 1, false]], 끊김: false, 때: 'ㄱ' };
    expect(심기지도답(지도, [5, 1])).toBe(true);
    expect(심기지도답(지도, [8.4, 1.2])).toBe(false);
    expect(심기지도답(지도, [20, 20])).toBeNull();
  });
});
