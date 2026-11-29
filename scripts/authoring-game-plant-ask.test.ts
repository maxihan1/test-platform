// 게임에 심기 묻기 — 미리보기를 자리후보로 옮겨 게임이 셈한 칸을 읽고, 끝나면 되돌리고, 게임이 도로 옮기면 답을 안 남긴다
import { describe, expect, it } from 'vitest';

import { 답합치기, 심기묻기 } from './authoring-game-plant-ask.js';

const 미리 = '/Player(Clone)/VisualRoot/Sniper_Level_1_Preview(Clone)';

// 가짜 게임 — 미리보기는 캐릭터 앞(로컬 0,0,1)에 붙어 있고, x 가 5 보다 크면 다리라 못 심는다. 되돌림이면 옮긴 자리를 게임이 곧 캐릭터 앞으로 되돌린다
const 가짜게임 = (덧: { 없음?: boolean; 되돌림?: boolean } = {}) => {
  const 부름: string[] = [];
  let 자리 = [1, 0.5, 2];
  const game = {
    call: async (c: Record<string, unknown>) => {
      부름.push(`${String(c.cmd)} ${String(c.prop)} ${String(c.value ?? '')}`.trim());
      if (c.cmd === 'set') {
        if (c.prop === 'Transform.position' && 덧.되돌림 !== true) 자리 = JSON.parse(String(c.value)) as number[];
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

  it('켜진 미리보기가 없거나, 옮긴 미리보기를 게임이 도로 옮기면 답을 안 남긴다 · 되돌리기는 한다', async () => {
    expect(await 심기묻기(가짜게임({ 없음: true }).game, '//*', 'PlantPreview.IsPositionFree', [[3, 4]], 안쉼)).toMatchObject({ 틀림: expect.stringContaining('심기 준비') });
    const { game, 부름 } = 가짜게임({ 되돌림: true });
    expect(await 심기묻기(game, '//*', 'PlantPreview.IsPositionFree', [[3, 4]], 안쉼)).toMatchObject({ 틀림: expect.stringContaining('도로 옮겼') });
    expect(부름.at(-1)).toBe('set Transform.localPosition [0,0,1]');
    expect(await 심기묻기(가짜게임().game, '//*', 'PlantPreview.Missing', [[3, 4]], 안쉼)).toMatchObject({ 틀림: expect.stringContaining('참거짓') });
  });

  it('같은 자리 · 같은 미리보기 답은 새 답으로 바꾸고, 다른 종류 미리보기 답은 둔다', () => {
    const 답 = (x: number, 됨: boolean, 미리보기: string) => ({ 자리: [x, 1] as const, 됨, 미리보기, 때: 'ㄱ' });
    expect(답합치기([답(1, true, '가'), 답(1, true, '나'), 답(2, true, '가')], [답(1, false, '가')])).toEqual([답(1, true, '나'), 답(2, true, '가'), 답(1, false, '가')]);
  });
});
