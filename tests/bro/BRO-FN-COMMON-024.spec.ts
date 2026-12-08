import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인화면 } from './pages/login.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-COMMON-024',
  name: '로그인 화면 로그인 응답을 늦게 오도록 모킹 후 [로그인] 선택 시 응답을 기다리는 동안 [로그인] 버튼이 비활성화된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['로그인 화면', '로그인 응답 늦춤 모킹'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 로그인화면(page);
  await test.step('로그인 화면 진입', async () => {
    await 화면.로그아웃상태로열기();
    await verify('[아이디] 입력칸이 노출된다', await 화면.아이디칸.isVisible(), true, { blocker: true });
  });
  await test.step('로그인 응답을 늦게 오도록 모킹 후 [로그인] 선택', async () => {
    let 요청받음: () => void = () => undefined;
    let 풀기: () => void = () => undefined;
    const 받은때 = new Promise<void>((r) => { 요청받음 = r; });
    const 푼때 = new Promise<void>((r) => { 풀기 = r; });
    await page.context().route('**/api/login', async (route) => {
      요청받음();
      await 푼때;
      await route.continue();
    });
    const 로그인응답 = page.waitForResponse((r) => r.url().endsWith('/api/login'));
    try {
      await 화면.입력(params.loginId ?? '', params.password ?? '');
      await 화면.로그인누르기();
      await 받은때;
      await verify('응답을 기다리는 동안 [로그인] 버튼이 비활성화된다', await 화면.제출버튼.isDisabled(), true);
    } finally {
      풀기();
      await 로그인응답;
      await page.context().unroute('**/api/login');
    }
  });
});
