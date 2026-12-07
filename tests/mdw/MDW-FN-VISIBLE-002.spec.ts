import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글올리기, 내번호 } from './helpers/api.helper.js';
import { 신규계정로그인 } from './helpers/account.helper.js';
import { 실시간피드화면 } from './pages/live.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-VISIBLE-002',
  name: '조용한 공개 글 게시 후 [실시간 피드] 진입 시 [실시간 피드]에 그 글이 표시되지 않는다',
  precondition: ['신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 피드 = new 실시간피드화면(page);
  const 머리 = 'MDW-FN-VISIBLE-002';
  const 본문 = `${머리} #tcvis unlisted 글`;

  await test.step('신규 가입 계정으로 로그인', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await verify('신규 가입 계정 번호가 조회된다', (await 내번호(page)) !== '', true, { blocker: true });
  });

  await test.step('조용한 공개 글 게시 후 [실시간 피드] 진입', async () => {
    await 글올리기(page, 본문, { 공개범위: 'unlisted' });
    await 글올리기(page, `${머리} 대조 글`, { 공개범위: 'public' });
    await 피드.열기();
    await 피드.배너문구(`${머리} 대조 글`).waitFor({ timeout: 15_000 });
    await verify('[실시간 피드]에 그 글이 표시되지 않는다', await 피드.배너문구(본문).isVisible(), false);
  });
});
