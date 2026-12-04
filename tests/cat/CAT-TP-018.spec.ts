import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { 악마한대치기 } from './helpers/plant-flow.helper.js';
import { 장면이름 } from './helpers/move.helper.js';
import { 고른캐릭터데이터, 캐릭터로들어가기 } from './helpers/table.helper.js';

const 보보치기 = defineCase({
  tcId: 'CAT-FN-CHAR-002',
  name: '보보로 Z 키 1회 입력 시 악마 체력이 60 줄어든다',
  platforms: ['windows'],
  precondition: ['보보 · 악마에 붙은 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CAT-TP-018',
  name: '소심한 눈사람에서 보보로 악마를 친다',
  platforms: ['windows'],
  precondition: [],
  cases: [보보치기],
});

test(procedure, async ({ game }) => {
  await test.cleanup('치울 것 없음', async () => undefined);

  await test.step('소심한 눈사람 판에 보보로 진입', async () => {
    await 캐릭터로들어가기(game, 'BoboData', '소심한 눈사람', 'BossRoom3');
  });

  await test.case(보보치기, async () => {
    await test.step('보보로 Z 키 1회 입력', async () => {
      await verify('소심한 눈사람 판이 노출된다', await 장면이름(game), 'BossRoom3', { blocker: true });
      await verify('보보 캐릭터 데이터가 표시된다', await 고른캐릭터데이터(game), 'BoboData', { blocker: true });
      const 값 = await 악마한대치기(game);
      await verify('악마 체력이 60 줄어든다', 값.준피해, 60);
    });
  });
});
