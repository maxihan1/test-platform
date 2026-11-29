// 게임에 심기 묻기 — 미리보기를 자리후보로 옮겨 게임이 셈한 칸을 읽고, 끝나면 되돌리고, 게임이 도로 옮기면 답을 안 남긴다
import { describe, expect, it } from 'vitest';

import { 답합치기, 심기묻기 } from './authoring-game-plant-ask.js';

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
      const 값: Record<string, unknown> = { 'Transform.localPosition': [0, 0, 1], 'Transform.position': 자리, 'PlantPreview.IsPositionFree': 자리[0]! <= 5 };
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
});
