import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정번호 } from './helpers/api.helper.js';
import { 팔로우요청화면 } from './pages/follow-requests.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-FOLREQ-001',
  name: 'req_yoon 계정 카드와 [승인] · [거부] 버튼이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  held: '보류 — 대기 중인 req_yoon 팔로우 요청(시드 요청은 이미 승인됐고 req_yoon 으로 로그인해야만 다시 만들 수 있다)',
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 요청 = new 팔로우요청화면(page);

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await verify('req_yoon 계정이 있다', (await 계정번호(page, 'req_yoon')).length > 0, true, { blocker: true });
  });

  await test.step('[팔로우 요청] 화면 진입', async () => {
    await 요청.열기();
    const 카드 = await verify('req_yoon 계정 카드가 노출된다', await 요청.요청('req_yoon').isVisible(), true);
    const 승인 = await verify('[승인] 버튼이 노출된다', await 요청.요청버튼('req_yoon', '승인').isVisible(), true);
    const 거부 = await verify('[거부] 버튼이 노출된다', await 요청.요청버튼('req_yoon', '거부').isVisible(), true);
    await verify('req_yoon 계정 카드와 [승인] · [거부] 버튼이 노출된다', 카드 && 승인 && 거부, true);
  });
});
