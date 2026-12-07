import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글올리기 } from './helpers/api.helper.js';
import { 다른계정새창 } from './helpers/account-window.helper.js';
import { 신규계정로그인 } from './helpers/account.helper.js';
import { 글상세화면 } from './pages/status-detail.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-VISIBLE-006',
  name: '두 번째 사용자로 그 글 주소 진입 시 그 글 본문이 표시된다',
  precondition: ['신규 가입 계정이 qa_user2 를 언급한 팔로워만 글'],
  params: z.object({
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 머리 = 'MDW-FN-VISIBLE-006';
  let 주소 = '';

  await test.step('신규 가입 계정이 팔로워만 글 게시', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    주소 = (await 글올리기(page, `@qa_user2 ${머리} 팔로워만 글`, { 공개범위: 'private' })).url;
    await verify('팔로워만 글 주소가 조회된다', 주소 !== '', true, { blocker: true });
  });

  await test.step('두 번째 사용자로 그 글 주소 진입', async () => {
    const 둘째 = await 다른계정새창(page, params.user2Id, params.user2Password);
    try {
      const 화면 = new 글상세화면(둘째);
      await 화면.열어보기(new URL(주소).pathname);
      await verify('그 글 본문이 표시된다', await 화면.문구(`${머리} 팔로워만 글`).isVisible(), true);
    } finally {
      await 둘째.context().close();
    }
  });
});
