import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';
import { 필터편집화면 } from './pages/filter-edit.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-FILTER-003',
  name: '키워드 줄이 하나 늘어난다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 웹 = new 계정확인웹화면(page);
  const 편집 = new 필터편집화면(page);
  let 전 = 0;

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 웹.홈열기();
    await verify('작성 상자가 노출된다', await 웹.작성.입력칸.isVisible(), true, { blocker: true });
  });

  await test.step('필터 추가 화면 진입', async () => {
    await 편집.열기();
    전 = await 편집.키워드칸들.count();
    await verify('키워드 줄이 노출된다', 전 > 0, true, { blocker: true });
  });

  await test.step('필터 추가 화면 [키워드 추가] 선택', async () => {
    await 편집.키워드추가누르기();
    await verify('키워드 줄이 하나 늘어난다', await 편집.키워드칸들.count(), 전 + 1);
  });
});
