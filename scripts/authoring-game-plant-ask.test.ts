// 게임에 심기 묻기 — 미리보기를 자리후보로 옮겨 게임이 셈한 칸을 읽고, 끝나면 되돌리고, 게임이 도로 옮기면 답을 안 남긴다 · 맵 훑기의 열린 칸으로 심기 지도
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { 물을칸고르기, type 심기지도, 심기지도답, 심기지도읽기, 심기지도파일, 훑기파일 } from './authoring-game-nav-file.js';
import { 답합치기, 심기묻기, 지도묻기 } from './authoring-game-plant-ask.js';

const 미리 = '/Player(Clone)/VisualRoot/Sniper_Level_1_Preview(Clone)';

// 가짜 게임 — 미리보기는 캐릭터 앞(로컬 0,0,1)에 붙어 있고, x 가 5 보다 크면 다리라 못 심는다. 되돌림이면 x 가 40 넘는 자리는 게임이 곧 캐릭터 앞으로 되돌린다
const 가짜게임 = (덧: { 없음?: boolean; 되돌림?: boolean; 배속?: number; 옮김실패?: boolean } = {}) => {
  const 부름: string[] = [];
  let 자리 = [1, 0.5, 2];
  const game = {
    call: async (c: Record<string, unknown>) => {
      부름.push(`${String(c.cmd)} ${String(c.prop)} ${String(c.value ?? '')}`.trim());
      if (c.cmd === 'timescale-get') return { ok: true, timeScale: 덧.배속 ?? 1 };
      if (c.cmd === 'set' && 덧.옮김실패 === true && c.prop === 'Transform.position') return { ok: false, error: '칸이 없습니다' };
      if (c.cmd === 'set') {
        const 새 = JSON.parse(String(c.value)) as number[];
        if (c.prop === 'Transform.position' && !(덧.되돌림 === true && 새[0]! > 40)) 자리 = 새;
        return { ok: true };
      }
      const 값: Record<string, unknown> = { 'Transform.localPosition': [0, 0, 1], 'Transform.position': 자리, 'PlantPreview.IsPositionFree': 자리[0]! <= 5, 'PlantPreview.IsPlantable': 자리[2]! <= 10 };
      return { ok: true, value: 값[String(c.prop)] };
    },
    findAll: async () => (덧.없음 === true ? [] : [{ path: 미리 }]),
  };
  return { game: game as never, 부름 };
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

  it('켜진 미리보기가 없거나 게임 시간이 멈췄으면 안 묻고, 옮긴 미리보기를 게임이 도로 옮기면 그 자리 답은 안 남기고 앞 답만 돌려준다 · 되돌리기는 한다', async () => {
    expect(await 심기묻기(가짜게임({ 없음: true }).game, '//*', 'PlantPreview.IsPositionFree', [[3, 4]], 안쉼)).toMatchObject({ 답: [], 틀림: expect.stringContaining('심기 준비') });
    expect(await 심기묻기(가짜게임({ 배속: 0 }).game, '//*', 'PlantPreview.IsPositionFree', [[3, 4]], 안쉼)).toMatchObject({ 답: [], 틀림: expect.stringContaining('게임 시간이 멈췄') });
    const { game, 부름 } = 가짜게임({ 되돌림: true });
    const r = await 심기묻기(game, '//*', 'PlantPreview.IsPositionFree', [[3, 4], [50, 31.5]], 안쉼);
    expect(r).toMatchObject({ 답: [{ 자리: [3, 4], 됨: true }], 틀림: expect.stringContaining('도로 옮겼') });
    expect(r.답).toHaveLength(1);
    expect(부름.at(-1)).toBe('set Transform.localPosition [0,0,1]');
    expect(await 심기묻기(가짜게임({ 옮김실패: true }).game, '//*', 'PlantPreview.IsPositionFree', [[3, 4]], 안쉼)).toMatchObject({ 틀림: expect.stringContaining('칸이 없습니다') });
    expect(await 심기묻기(가짜게임().game, '//*', 'PlantPreview.Missing', [[3, 4]], 안쉼)).toMatchObject({ 틀림: expect.stringContaining('참거짓') });
  });

  it('게임 시간이 느리면 FixedUpdate 세 번이 지나도록 더 기다린다', async () => {
    const 쉰: number[] = [];
    await 심기묻기(가짜게임({ 배속: 0.1 }).game, '//*', 'PlantPreview.IsPositionFree', [[3, 4]], async (ms) => { 쉰.push(ms); });
    expect(쉰).toEqual([600]);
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

  it('자리는 간격 칸 거리 안에서 가장 가까운 물은 칸의 답을 따르고, 그 안에 물은 칸이 없으면 모름이다', () => {
    const 지도: 심기지도 = { 곳, 칸크기: 1, 간격: 2, 미리보기: 'ㄱ', 판정: 'ㄴ', 칸들: [[5, 1, true], [8, 1, false]], 끊김: false, 때: 'ㄱ' };
    expect(심기지도답(지도, [5, 1])).toBe(true);
    expect(심기지도답(지도, [8.4, 1.2])).toBe(false);
    expect(심기지도답(지도, [20, 20])).toBeNull();
  });
});
