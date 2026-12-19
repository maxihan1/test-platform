import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 바뀔때까지읽기 } from './helpers/wait.helper.js';
import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { GM상태 } from './helpers/gm.helper.js';
import { 부른것주소, 처치할때까지, 한마리만부르기 } from './helpers/dungeon.helper.js';
import { 던전들어가기, 로그인화면으로, 로비로, 지금장면 } from './helpers/play.helper.js';

const 경험치저장 = defineCase({
  tcId: 'BRMO-FN-SAVE-007',
  name: '로비 화면 임프 1마리 처치 후 저장 기다리기 시 "/gm stat" 경험치가 다시 접속한 뒤에도 같게 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 처치수저장 = defineCase({
  tcId: 'BRMO-FN-SAVE-012',
  name: '임프 1마리 소환 상태에서 임프 1마리 처치 후 다시 접속 시 "/gm stat" 처치 수가 처치 전보다 1 많게 표시된다',
  platforms: ['android'],
  precondition: ['임프 1마리 소환 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-033',
  name: '저장 — 던전에서 차례로 해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [경험치저장, 처치수저장],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 저장기다리기 = async (): Promise<Record<string, string>> => 바뀔때까지읽기(async () => GM상태(game), (상태) => 상태['저장대기'] === '아니오', 30);
  const 다시접속 = async (): Promise<void> => {
    await 로그인화면으로(game);
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
  };
  const 임프하나 = async (): Promise<number> => {
    await 던전들어가기(game);
    return 한마리만부르기(game, 'imp');
  };

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원을 기준 상태로 되돌린다(레벨 · 경험치 · 방)', async () => {
    await 기준으로되돌리기(admin, [일반]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(경험치저장, async () => {
    await test.step('임프 1마리 처치 후 저장 기다리기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      await verify('던전에 임프 1마리가 소환된다', await 임프하나(), 1, { blocker: true });
      const 처치전경험치 = (await GM상태(game))['경험치'] ?? null;
      await 처치할때까지(game, 부른것주소('imp'));
      const 앞경험치 = (await 저장기다리기())['경험치'] ?? null;
      await verify('임프 처치 뒤 경험치가 오른 값으로 표시된다', Number(앞경험치) > Number(처치전경험치), true, { blocker: true });
      await 다시접속();
      await verify('"/gm stat" 경험치가 다시 접속한 뒤에도 같게 표시된다', (await GM상태(game))['경험치'] ?? null, 앞경험치);
    });
  });

  await test.case(처치수저장, async () => {
    await test.step('던전에 임프 1마리 소환', async () => {
      await verify('임프 1마리 소환 상태', await 임프하나(), 1, { blocker: true });
    });
    await test.step('임프 1마리 처치 후 다시 접속', async () => {
      const 앞처치 = Number((await GM상태(game))['처치'] ?? NaN);
      await 처치할때까지(game, 부른것주소('imp'));
      await 저장기다리기();
      await 다시접속();
      await verify('"/gm stat" 처치 수가 처치 전보다 1 많게 표시된다', Number((await GM상태(game))['처치'] ?? NaN) - 앞처치, 1);
    });
  });
});
