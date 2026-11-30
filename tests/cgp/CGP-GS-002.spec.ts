import { defineCase, test, verify } from '@platform/kit';

import { 메인메뉴로, 튜토리얼에들어가기 } from './helpers/flow.helper.js';
import { 튜토리얼과제 } from './helpers/tutorial-step.helper.js';

export const spec = defineCase({
  tcId: 'CGP-GS-002',
  name: '튜토리얼 과제를 이동부터 식물 심기까지 차례로 하면 과제마다 끝나고 다음 과제로 넘어간다',
  platforms: ['windows'],
  precondition: ['루미 · 튜토리얼 「이동」 과제 앞'],
  params: null,
  expected: null,
});

test(spec, async ({ game }) => {
  await test.cleanup('메인 메뉴로 돌아가기', async () => {
    await 메인메뉴로(game).catch(() => undefined);
  });
  const 화면 = await 튜토리얼에들어가기(game);
  await test.step('이동 · 공격 · 폭탄 · 처치 · 고기 줍기 · 식물 심기 과제를 차례로 한다', async () => {
    const 카드: Record<string, string> = {};
    let 멈춤: unknown;
    let 차례: string[] = [];
    try {
      const 값 = await 튜토리얼과제(game, true, async (과제) => {
        카드[과제] = (await 화면.카드떴나(6_000)) ? await 화면.카드제목() : '';
      });
      차례 = String(값.차례 ?? '').split('>');
    } catch (e) {
      멈춤 = e;
    }
    const 다음 = (과제: string) => {
      const i = 차례.indexOf(과제);
      return i < 0 ? '' : (차례[i + 1] ?? '');
    };
    const 다음카드 = (과제: string) => 카드[다음(과제)] ?? '';
    const 이동뒤 = await verify('이동 과제 다음 과제의 카드 제목은 「공격」이다', 다음카드('MoveToTarget'), '공격');
    await verify('목표 지점에 닿으면 이동 과제가 끝나고 다음 「공격」 카드가 뜬다', 이동뒤, true);
    await verify('서 있는 악마를 Z 로 치면 「공격」 과제가 끝나고 「폭탄」 과제로 넘어간다', 다음카드('AttackDevil'), '폭탄');
    await verify('악마에게 폭탄을 던지면 「폭탄」 과제가 끝나고 「처치」 과제로 넘어간다', 다음카드('BombDevil'), '처치');
    await verify('악마를 처치하면 「처치」 과제가 끝나고 「고기 줍기」 과제로 넘어간다', 다음카드('KillDevil'), '고기 줍기');
    await verify('떨어진 고기를 주우면 「고기 줍기」 과제가 끝나고 「식물 심기」 과제로 넘어간다', 다음카드('PickUpMeat'), '식물 심기');
    await verify('X 를 두 번 눌러 식물을 심으면 「식물 심기」 과제가 끝나고 다음 과제로 넘어간다', 다음('PlantSeed') !== '', true);
    if (멈춤 !== undefined) throw 멈춤;
  });
});
