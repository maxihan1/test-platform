import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고양이되돌리기, 고양이종류읽기, 불꽃레벨2로올리기, 지금고양이 } from './helpers/case-menu.helper.js';
import { 판에들어가기 } from './helpers/flow.helper.js';

const 레벨업고기 = defineCase({
  tcId: 'CGP-FN-747',
  name: '캣피로 불꽃을 레벨 2 로 올리면 레벨업 고기가 5 에서 20% 줄어든 4 다',
  platforms: ['windows'],
  precondition: ['캣피로 첫 맵에 들어가 있다'],
  elements: ['object:Player'],
  params: null,
  expected: z.object({
    기본고기: z.number().describe('불꽃 레벨 1 을 레벨 2 로 올리는 데 드는 고기 — 식물 표의 「다음 레벨 고기」').default(5),
    덜드는비율: z.number().describe('캣피가 덜 쓰는 고기 비율').default(0.2),
  }),
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-026',
  name: '캣피 스테이지 — 레벨업 고기',
  platforms: ['windows'],
  precondition: ['게임이 켜져 메인 메뉴에 있다'],
  cases: [레벨업고기],
});

test(procedure, async ({ game }) => {
  let 처음고양이: string | undefined;

  await test.cleanup('캐릭터 선택 화면에서 처음 고양이로 되돌리고 메인 메뉴로 돌아간다', async () => {
    await 고양이되돌리기(game, 처음고양이);
  });

  await test.case(레벨업고기, async ({ expected }) => {
    await test.step('캣피를 골라 첫 맵에 들어간다', async () => {
      처음고양이 = await 지금고양이(game);
      await 판에들어가기(game, { 고양이: '캣피' });
      await verify('캣피로 첫 맵에 들어가 있다', await 고양이종류읽기(game), 'CatfyData', { blocker: true });
    });
    await test.step('첫 맵에서 캣피로 불꽃 레벨 1 에 고기를 먹여 레벨 2 로 올린다', async () => {
      const 올림 = await 불꽃레벨2로올리기(game);
      await verify('먹인 식물이 불꽃이다', 올림.종류, 'RedFlower');
      await verify('식물이 레벨 2 가 된다', 올림.레벨, 2);
      await verify('레벨업 고기가 5 에서 20% 줄어든 4 다', 올림.먹인고기, Math.round(expected.기본고기 * (1 - expected.덜드는비율)));
    });
  });
});
