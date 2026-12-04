import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import {
  던질거리에악마가올때까지,
  보스가나올때까지,
  보스마법까지기다리기,
  보스5칸앞으로가기,
  보스이름,
  식물키우기,
  자리에심기,
  종류식물,
  폭탄던져기절보기,
  폭탄쿨이풀릴때까지,
} from './helpers/combat.helper.js';
import { 눈사람보스나올때까지, 눈사람웨이브넘기기 } from './helpers/observe.helper.js';
import { 캐릭터, 판들어가기 } from './helpers/select.helper.js';
import { 무적켜기 } from './helpers/game-call.helper.js';

const 보스기절없음 = defineCase({
  tcId: 'CAT-FN-CHAR-009',
  name: '소심한 눈사람 판 보스 쪽으로 Q 키 입력 시 보스가 기절 상태로 변경되지 않는다',
  platforms: ['windows'],
  precondition: ['소심한 눈사람 판 보스 웨이브 · 보스 5칸 앞'],
  params: null,
  expected: null,
});

const 보스마법 = defineCase({
  tcId: 'CAT-FN-PLANT-042',
  name: '소심한 눈사람 판 보스 마법까지 대기 시 마법을 맞은 식물이 기절 상태로 변경된다',
  platforms: ['windows'],
  precondition: ['소심한 눈사람 판 보스 웨이브 · 불 꽃 1개'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CAT-TP-020',
  name: '소심한 눈사람 보스 웨이브로 넘겨 보스에 폭탄을 던지고 보스 마법을 본다',
  platforms: ['windows'],
  precondition: [],
  cases: [보스마법, 보스기절없음],
});

test(procedure, async ({ game }) => {
  await test.cleanup('치울 것 없음', async () => undefined);

  await test.step('소심한 눈사람 판 진입', async () => {
    await 판들어가기(game, { 캐릭터: 캐릭터.루미, 식물: ['불 꽃', '눈 버섯', '독뿡이'], 맵: '소심한 눈사람' });
  });

  await test.case(보스마법, async () => {
    let 식물: string | null = null;
    await test.step('불 꽃 심고 보스 웨이브까지 넘기기', async () => {
      await 무적켜기(game);
      await game.setupCall('/Player(Clone)', 'PlayerStatus.AddMeatNum', [300]);
      await 자리에심기(game, 13, 30, 'RedFlower');
      await 식물키우기(game, 'RedFlower', 5);
      await 눈사람웨이브넘기기(game, 4);
      await verify('보스 웨이브에 보스가 노출된다', (await 눈사람보스나올때까지(game)) !== null, true, { blocker: true });
      식물 = (await 종류식물(game, 'RedFlower'))?.주소 ?? null;
      await verify('불 꽃이 1개 표시된다', 식물 !== null, true, { blocker: true });
    });
    await test.step('보스 마법까지 대기', async () => {
      await verify('마법을 맞은 식물이 기절 상태로 변경된다', 식물 !== null && (await 보스마법까지기다리기(game, 식물, 90)), true);
    });
  });

  await test.case(보스기절없음, async () => {
    let 보스: string | null = null;
    await test.step('보스 웨이브까지 넘기기', async () => {
      await verify('보스 웨이브에 보스가 노출된다', (await 보스가나올때까지(game, 30)) !== null, true, { blocker: true });
    });
    await test.step('보스 5칸 앞 대기', async () => {
      await 보스5칸앞으로가기(game);
      await verify('폭탄 쿨타임이 0 으로 표시된다', await 폭탄쿨이풀릴때까지(game), true, { blocker: true });
      for (let i = 0; i < 6 && 보스 === null; i++) {
        await 보스5칸앞으로가기(game);
        보스 = await 던질거리에악마가올때까지(game, 5, 15, 보스이름);
      }
      await verify('보스가 5칸 앞에 노출된다', 보스 !== null, true, { blocker: true });
    });
    await test.step('보스 쪽으로 Q 키 입력', async () => {
      await verify('보스가 기절 상태로 변경되지 않는다', 보스 !== null && (await 폭탄던져기절보기(game, 보스)), false);
    });
  });
});
