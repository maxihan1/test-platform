import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { type 다른계정글, 다른계정글올리기, 다른계정정리 } from './helpers/post-data.helper.js';
import { 신규계정로그인 } from './helpers/account.helper.js';
import { 글상세화면 } from './pages/status-detail.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-DM-004',
  name: '신규 가입 계정으로 그 글 주소 진입 시 그 글 본문이 노출되지 않는다',
  precondition: ['일반 회원이 qa_user2 에게 보낸 개인 멘션'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 글상세화면(page);
  const 머리 = 'MDW-FN-DM-004 개인 멘션';
  let 남: 다른계정글 | undefined;

  try {
    await test.step('일반 회원이 qa_user2 에게 개인 멘션 게시 후 신규 가입 계정으로 로그인', async () => {
      남 = await 다른계정글올리기(page, params.userId, params.userPassword, 머리, `@qa_user2 ${머리}`, { visibility: 'direct' });
      await 신규계정로그인(page, params.adminId, params.adminPassword);
      await verify('개인 멘션 글 주소가 조회된다', 남.글.url !== '', true, { blocker: true });
    });

    await test.step('신규 가입 계정으로 그 글 주소 진입', async () => {
      if (!남) throw new Error('개인 멘션 글이 없다');
      await 화면.열어보기(new URL(남.글.url).pathname);
      await 화면.본문또는없음기다리기(머리);
      await verify('그 글 본문이 노출되지 않는다', await 화면.문구(머리).isVisible(), false);
    });
  } finally {
    await 다른계정정리(남);
  }
});
