import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import {
  마지막웨이브시작까지,
  미리보기닫기,
  새튜토리얼에들어가기,
  세계수가쓰러질때까지지켜보기,
} from './helpers/case-tutorial.helper.js';
import { 튜토리얼화면 } from './pages/tutorial.page.js';

const 지기 = defineCase({
  tcId: 'CGP-FN-764',
  name: '튜토리얼에서 세계수 체력이 0 이 되면 「패 배」가 뜬다',
  platforms: ['windows'],
  precondition: ['튜토리얼 마지막 웨이브에서 악마를 막지 않는다'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-038',
  name: '튜토리얼 마지막 웨이브에서 지기',
  platforms: ['windows'],
  precondition: [],
  cases: [지기],
});

test(procedure, async ({ game }) => {
  const 화면 = 튜토리얼화면.잡기(game);

  await test.cleanup('열려 있는 심기 미리보기를 닫는다', async () => {
    await 미리보기닫기(game);
  });

  await test.case(지기, async () => {
    await test.step('튜토리얼 마지막 웨이브를 막지 않는 것을 준비한다', async () => {
      await 새튜토리얼에들어가기(game);
      await 마지막웨이브시작까지(game);
      await verify('튜토리얼 마지막 웨이브에서 악마를 막지 않는다', (await 화면.심긴식물들()).length, 0, { blocker: true });
    });
    await test.step('튜토리얼 세계수 체력이 0 이 될 때까지 둔다', async () => {
      const 결과 = await 세계수가쓰러질때까지지켜보기(화면, 180_000);
      const 체력 = await verify('튜토리얼 세계수 체력이 0 이 된다', 결과.최소체력, 0);
      const 패배 = await verify('튜토리얼 끝에 「패 배」 글이 뜬다', 결과.패배글, '패 배');
      await verify('튜토리얼에서 세계수 체력이 0 이 되면 「패 배」가 뜬다', 체력 && 패배, true);
    });
  });
});
