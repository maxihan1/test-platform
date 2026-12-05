import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 응답바꾸기 } from './helpers/mock.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 시작하기화면 } from './pages/start.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-HOME-008',
  name: '추천이 없는 시작하기 [사람들을 팔로우하기] 화면 진입 시 "안타깝지만 아직은 아무 것도 보여드릴 수 없습니다" 문구가 노출된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 홈 = new 홈화면(page);
  const 시작 = new 시작하기화면(page);
  let 풀기: (() => Promise<void>) | undefined;

  try {
    await test.step('신규 가입 계정으로 로그인', async () => {
      await 신규계정로그인(page, params.adminId, params.adminPassword);
      await 홈.메뉴.그려질때까지();
      await verify('[메인] 메뉴가 노출된다', await 홈.메뉴.메인.isVisible(), true, { blocker: true });
    });

    await test.step('추천이 없는 시작하기 [사람들을 팔로우하기] 화면 진입', async () => {
      풀기 = await 응답바꾸기(page, (주소) => 주소.pathname === '/api/v2/suggestions', { json: [] });
      await 시작.열기();
      const 떴다 = await 시작.추천없음.waitFor({ timeout: 10_000 }).then(() => true, () => false);
      await verify('"안타깝지만 아직은 아무 것도 보여드릴 수 없습니다" 문구가 노출된다', 떴다, true);
    });
  } finally {
    if (풀기) await 풀기();
  }
});
