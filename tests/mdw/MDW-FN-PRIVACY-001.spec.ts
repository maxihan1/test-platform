import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 개인정보화면 } from './pages/privacy.page.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PRIVACY-001',
  name: '[개인정보와 도달] 화면 진입 시 "나를 발견하기 기능에서 추천"과 "공개 게시물을 검색 결과에 포함시키기"가 꺼짐으로 표시된다',
  precondition: ['시작하기를 건너뛴 신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 웹 = new 계정확인웹화면(page);
  const 개인 = new 개인정보화면(page);

  await test.step('신규 가입 계정으로 로그인', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await verify('신규 가입 계정으로 로그인된다', 웹.경로().startsWith('/auth/'), false, { blocker: true });
  });

  await test.step('[개인정보와 도달] 화면 진입', async () => {
    await 개인.열기();
    const 확인1 = await verify('"나를 발견하기 기능에서 추천"이 꺼짐으로 표시된다', await 개인.켜짐(개인.발견추천), false);
    const 확인2 = await verify('"공개 게시물을 검색 결과에 포함시키기"가 꺼짐으로 표시된다', await 개인.켜짐(개인.검색포함), false);
    await verify('"나를 발견하기 기능에서 추천"과 "공개 게시물을 검색 결과에 포함시키기"가 꺼짐으로 표시된다', 확인1 && 확인2, true);
  });
});
