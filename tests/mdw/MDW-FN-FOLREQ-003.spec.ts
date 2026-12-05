import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 내사용자명 } from './helpers/profile-data.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 팔로워목록화면 } from './pages/follow-list.page.js';
import { 팔로우요청화면 } from './pages/follow-requests.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-FOLREQ-003',
  name: 'req_yoon 요청 [승인] 선택 시 req_yoon 이 내 팔로워 목록에 표시된다',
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
  const 목록 = new 팔로워목록화면(page);
  let 사용자명 = '';

  await test.step('일반 회원 로그인 후 [팔로우 요청] 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    사용자명 = await 내사용자명(page);
    await 요청.열기();
    await verify('req_yoon 요청이 노출된다', await 요청.요청('req_yoon').isVisible(), true, { blocker: true });
  });

  await test.step('req_yoon 요청 [승인] 선택', async () => {
    await 요청.요청처리('req_yoon', '승인');
    await 목록.팔로워열기(사용자명);
    await verify('req_yoon 이 내 팔로워 목록에 표시된다', await 나타났나(목록.카드('req_yoon')), true);
  });
});
