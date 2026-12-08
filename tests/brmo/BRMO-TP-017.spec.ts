import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { GM모두처치, GM보스처치, GM순간이동, GM읽기, 값꺼내기, 계정되돌리기, 방로비로 } from './helpers/game-state.helper.js';
import { 저장될때까지 } from './helpers/ops-wait.helper.js';
import { 던전들어가기, 로그인하기, 로비로, 메인메뉴로 } from './helpers/scene.helper.js';

const 처치남음 = defineCase({
  tcId: 'BRMO-FN-SAVE-012',
  name: '던전 화면 메인 메뉴로 나간 뒤 다시 로그인 후 GM stat 명령 입력 시 GM stat 처치 수가 다시 로그인 앞과 같게 표시된다',
  platforms: ['android'],
  precondition: ['던전 화면 · 임프 처치 후 저장 완료 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 따로셈 = defineCase({
  tcId: 'BRMO-FN-REWARD-015',
  name: '던전 화면 임프 처치 · 보스 처치 후 GM stat 명령 입력 시 GM stat 처치와 보스처치가 따로 표시된다',
  platforms: ['android'],
  precondition: ['던전 화면 · 임프 처치 · 보스 처치 후 저장 완료 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-017',
  name: '던전에서 임프를 모두 처치하고 보스를 처치한 뒤 다시 로그인해 처치 수가 따로 남는지 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [처치남음, 따로셈],
});

test(procedure, async ({ game, admin, params }) => {
  const 아이디 = params.loginId ?? '';
  const 비밀번호 = params.loginPassword ?? '';
  const 처치수 = async (): Promise<{ 처치: number; 보스처치: number }> => {
    const 줄들 = await GM읽기(game, 'stat');
    return {
      처치: Number(값꺼내기(줄들, '처치')),
      보스처치: Number(값꺼내기(줄들, '보스처치')),
    };
  };

  await test.cleanup('방을 로비로 · 일반 회원 레벨 · 골드를 기준 상태로 되돌린다', async () => {
    await 방로비로(admin);
    await 메인메뉴로(game);
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('일반 회원 로그인 후 로비 진입', async () => {
    await 로그인하기(game, 아이디, 비밀번호);
    await 로비로(game, admin);
  });

  await test.case(처치남음, async () => {
    await test.step('메인 메뉴로 나간 뒤 다시 로그인 후 GM stat 명령 입력', async () => {
      await 로그인하기(game, 아이디, 비밀번호);
      await 로비로(game, admin);
      await 던전들어가기(game);
      const 처음 = await 처치수();
      await GM모두처치(game);
      await 저장될때까지(game);
      const 앞 = await 처치수();
      await verify('던전에서 임프 처치 수가 늘어난다', 앞.처치 > 처음.처치, true, { blocker: true });
      await 메인메뉴로(game);
      await 로그인하기(game, 아이디, 비밀번호);
      await verify('GM stat 처치 수가 다시 로그인 앞과 같게 표시된다', (await 처치수()).처치, 앞.처치);
    });
  });

  await test.case(따로셈, async () => {
    await test.step('GM stat 명령 입력', async () => {
      await 로그인하기(game, 아이디, 비밀번호);
      await 던전들어가기(game);
      await GM모두처치(game);
      const 앞 = await 처치수();
      await GM순간이동(game, 'boss');
      await GM보스처치(game);
      await 로비로(game, admin);
      await 저장될때까지(game);
      const 뒤 = await 처치수();
      await verify('보스 처치가 저장된다', 뒤.보스처치 > 앞.보스처치, true, {
        blocker: true,
      });
      const 임프그대로 = await verify('GM stat 처치가 보스 처치 앞과 같게 표시된다', 뒤.처치, 앞.처치);
      const 보스하나 = await verify('GM stat 보스처치가 1 늘어난다', 뒤.보스처치, 앞.보스처치 + 1);
      await verify('GM stat 처치와 보스처치가 따로 표시된다', 임프그대로 && 보스하나, true);
    });
  });
});
