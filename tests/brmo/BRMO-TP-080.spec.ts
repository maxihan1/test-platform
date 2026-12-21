import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { GM퀘스트처음, 열린창모두닫기 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 일일퀘스트창 } from './pages/quest.page.js';

const 진행막대 = defineCase({
  tcId: 'BRMO-FN-QUEST-009',
  name: '퀘스트 첫 줄 진행 글 읽기 시 진행 막대와 "/" 진행 글이 표시된다',
  platforms: ['android'],
  precondition: ['일일 퀘스트 처음 상태'],
  elements: ['quest:임프 30마리 처치'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-080',
  name: '일일 퀘스트 — 로비에서 차례로 해 본다 (2)',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [진행막대],
});

test(procedure, async ({ game, admin, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원을 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [회원]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 회원.아이디, 회원.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(진행막대, async () => {
    await test.step('퀘스트 첫 줄 진행 글 읽기', async () => {
      await GM퀘스트처음(game);
      await 열린창모두닫기(game);
      const 퀘스트 = await 일일퀘스트창.열기(game);
      await verify('일일 퀘스트 처음 상태', (await 퀘스트.줄글('임프 30마리 처치')).진행, '0/30', { blocker: true });
      const 막대 = await verify('"임프 30마리 처치" 줄에 진행 막대가 노출된다', await 퀘스트.진행막대보이나('임프 30마리 처치'), true);
      const 글 = await verify('"임프 30마리 처치" 진행 글이 "0/30" 으로 표시된다', (await 퀘스트.줄글('임프 30마리 처치')).진행, '0/30');
      await verify('진행 막대와 "/" 진행 글이 표시된다', 막대 && 글, true);
    });
  });
});
