import { defineCase, repeatUntil, test, verify } from '@platform/kit';

import { 메인메뉴로, 판에들어가기 } from './helpers/flow.helper.js';
import { 걸어가기, 보고먹이기, 심긴식물, 심기 } from './helpers/stage.helper.js';

export const spec = defineCase({
  tcId: 'CGP-GS-001',
  name: '불꽃에 C 로 고기를 먹여 성장을 끝까지 채우면 불꽃이 레벨 2 로 오른다',
  platforms: ['windows'],
  precondition: ['루미 · 1P · 첫 맵 「소심한 눈사람」에 불꽃 레벨 1 하나가 심겨 있다'],
  params: null,
  expected: null,
});

test(spec, async ({ game }) => {
  await test.cleanup('메인 메뉴로 돌아간다', async () => {
    await 메인메뉴로(game).catch(() => undefined);
  });
  await 판에들어가기(game, { 고양이: '루미', 식물들: ['불 꽃', '쌍둥이 꽃', '아기별꽃'] });
  await 걸어가기(game, 26, 30.3, 8, 0.5);
  await 걸어가기(game, 28, 34.3, 8, 0.4);
  await 심기(game, 0);
  const 불꽃 = (await 심긴식물(game)).find((p) => p.종류 === 'RedFlower');
  if (불꽃 === undefined) throw new Error('첫 맵 (28,34.3) 에 불꽃을 심지 못했습니다');
  await test.step('불꽃에 C 로 고기를 먹여 성장을 끝까지 채운다', async () => {
    let 레벨 = 불꽃.레벨;
    let 멈춤: unknown;
    try {
      await repeatUntil(() => 보고먹이기(game, 불꽃, 1, 2).then(() => undefined), {
        progress: async () => {
          const 곁 = (await 심긴식물(game)).filter((p) => p.종류 === 'RedFlower').sort((a, b) => Math.hypot(a.x - 불꽃.x, a.z - 불꽃.z) - Math.hypot(b.x - 불꽃.x, b.z - 불꽃.z))[0];
          레벨 = 곁?.레벨 ?? 레벨;
          return 레벨;
        },
        goal: 2,
        stallMs: 40_000,
      });
    } catch (e) {
      멈춤 = e;
    }
    await verify('불꽃에 C 로 고기를 먹여 성장을 끝까지 채우면 불꽃이 레벨 2 로 오른다', 레벨, 2);
    if (멈춤 !== undefined) throw 멈춤;
  });
});
