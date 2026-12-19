import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 가방개수맞추기, 가방속개수, 전리품고정풀기 } from './helpers/items.helper.js';
import { 바뀔때까지 } from './helpers/wait.helper.js';
import { 계정꺼내기, 기준으로되돌리기, 접속읽기 } from './helpers/game-state.helper.js';
import { GM골드, GM모두처치, GM상태, GM전리품, GM체력, GM표 } from './helpers/gm.helper.js';
import { 던전들어가기, 로비로, 지금장면 } from './helpers/play.helper.js';
import { 가방창 } from './pages/bag.page.js';

const 묶음사용 = defineCase({
  tcId: 'BRMO-FN-BAG-018',
  name: '던전 가방 "체력 물약 x3" 줄 [사용] 버튼 선택 시 묶음 줄 "체력 물약" 이 1개 줄어 표시된다',
  platforms: ['android'],
  precondition: ['체력 300 · "체력 물약" 3개 던전 단독 진입 상태'],
  elements: ['item:체력 물약'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-132',
  name: '가방 — 던전에서 차례로 해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [묶음사용],
});

test(procedure, async ({ game, admin, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');

  await test.cleanup('전리품 고정을 풀고 봇 · 점검 · QA 공지를 치운 뒤 일반 회원을 기준 상태로 되돌린다', async () => {
    await 전리품고정풀기(game);
    await 기준으로되돌리기(admin, [회원]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 회원.아이디, 회원.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(묶음사용, async () => {
    await test.step('던전 가방 "체력 물약 x3" 줄 [사용] 버튼 선택', async () => {
      await 던전들어가기(game, 0);
      await GM전리품(game, 'none');
      await GM모두처치(game);
      await GM골드(game, 1000);
      await 가방개수맞추기(game, '체력 물약', 3);
      await GM체력(game, 300);
      const 체력 = await verify('서버 체력이 300/1200 으로 표시된다', (await GM상태(game))['체력'], '300/1200', { blocker: true });
      const 물약 = await verify('서버 가방에 "체력 물약"이 3개 표시된다', 가방속개수(await GM표(game, 'bag'), '체력 물약'), 3, { blocker: true });
      const 인원 = await verify('던전 인원이 1명으로 표시된다', (await 접속읽기(admin)).players.length, 1, { blocker: true });
      await verify('체력 300 · "체력 물약" 3개 던전 단독 진입 상태', 체력 && 물약 && 인원, true, { blocker: true });
      const 가방 = await 가방창.열기(game);
      const 앞 = (await 가방.줄글('체력 물약')).이름글;
      await 가방.사용('체력 물약');
      await verify('묶음 줄 "체력 물약" 이 1개 줄어 표시된다', await 바뀔때까지(async () => (await 가방.줄글('체력 물약')).이름글, 앞), '체력 물약 x2');
    });
  });
});
