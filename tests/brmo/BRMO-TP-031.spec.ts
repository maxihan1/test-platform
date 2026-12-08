import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { GM모두처치, GM부르기, GM읽기, 값꺼내기, 계정되돌리기 } from './helpers/game-state.helper.js';
import { 안내닫힌던전으로, 항아리골라두기 } from './helpers/dungeon.helper.js';
import { 던전들어가기, 로그인하기, 로비로 } from './helpers/scene.helper.js';
import { 던전화면 } from './pages/dungeon.page.js';

const 들기버튼 = defineCase({
  tcId: 'BRMO-FN-ACT-010',
  name: '던전 화면 항아리 선택 시 GM stat 행동 버튼 첫 스킬이 "들기" 로 표시된다',
  platforms: ['android'],
  precondition: ['던전 화면 · 내 앞에 항아리 1개 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 내려놓기버튼 = defineCase({
  tcId: 'BRMO-FN-ACT-009',
  name: '던전 화면 [공격] 버튼 선택으로 항아리 들기 시 GM stat 행동 버튼 첫 스킬이 "내려놓기" 로 표시된다',
  platforms: ['android'],
  precondition: ['던전 화면 · 항아리 선택 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-031',
  name: '던전에서 항아리를 불러내 고른 뒤 들어 올리며 [공격] 버튼 행동이 바뀌는 것을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태', '탱커 던전 입장 상태'],
  cases: [들기버튼, 내려놓기버튼],
});

test(procedure, async ({ game, admin, params }) => {
  const 화면 = new 던전화면(game);

  await test.cleanup('일반 회원 기준 상태로 되돌리기(적 처치로 오른 레벨)', async () => {
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('일반 회원 로그인 후 탱커로 던전 진입', async () => {
    await 로그인하기(game, params.loginId ?? '', params.loginPassword ?? '');
    await 로비로(game, admin);
    await 던전들어가기(game, 0);
  });

  await test.case(들기버튼, async () => {
    await test.step('항아리 선택', async () => {
      await 안내닫힌던전으로(game);
      await GM모두처치(game);
      await GM부르기(game, 'pot');
      const 있음 = await game.waitFor(던전화면.항아리, { timeoutMs: 10_000 }).then(
        () => true,
        () => false,
      );
      await verify('내 앞에 항아리가 1개 노출된다', 있음, true, {
        blocker: true,
      });
      await 화면.항아리고르기();
      const 첫스킬 = (값꺼내기(await GM읽기(game, 'stat'), '스킬') ?? '').split(',')[0];
      await verify('GM stat 행동 버튼 첫 스킬이 "들기" 로 표시된다', 첫스킬, '들기');
    });
  });

  await test.case(내려놓기버튼, async () => {
    await test.step('[공격] 버튼 선택으로 항아리 들기', async () => {
      await 항아리골라두기(game);
      await verify('항아리가 대상으로 골라진다', (await 화면.내대상번호()) !== 0, true, { blocker: true });
      await 화면.들기();
      const 첫스킬 = (값꺼내기(await GM읽기(game, 'stat'), '스킬') ?? '').split(',')[0];
      await verify('GM stat 행동 버튼 첫 스킬이 "내려놓기" 로 표시된다', 첫스킬, '내려놓기');
    });
  });
});
