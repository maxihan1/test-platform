import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';
import { 필터편집화면 } from './pages/filter-edit.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-FILTER-002',
  name: '만기 [영원히] 등 선택지와 필터 동작 [경고와 함께 숨기기] · [경고와 함께 미디어 숨기기] · [완전히 숨기기]가 노출된다',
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

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 웹.홈열기();
    await verify('작성 상자가 노출된다', await 웹.작성.입력칸.isVisible(), true, { blocker: true });
  });

  await test.step('필터 추가 화면 진입', async () => {
    await 편집.열기();
    const 만기 = await verify('만기 [영원히] 선택지가 노출된다', (await 편집.만기선택지()).includes('영원히'), true);
    const 경고 = await verify('필터 동작 [경고와 함께 숨기기]가 노출된다', await 편집.동작('경고와 함께 숨기기').isVisible(), true);
    const 미디어 = await verify('필터 동작 [경고와 함께 미디어 숨기기]가 노출된다', await 편집.동작('경고와 함께 미디어 숨기기').isVisible(), true);
    const 완전 = await verify('필터 동작 [완전히 숨기기]가 노출된다', await 편집.동작('완전히 숨기기').isVisible(), true);
    await verify('만기 [영원히] 등 선택지와 필터 동작 [경고와 함께 숨기기] · [경고와 함께 미디어 숨기기] · [완전히 숨기기]가 노출된다', 만기 && 경고 && 미디어 && 완전, true);
  });
});
