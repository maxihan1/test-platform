import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';
import { 로그인화면 } from './pages/sign-in.page.js';
import { 설정메뉴 } from './components/settings.component.js';

export const spec = defineCase({
  tcId: 'MDW-FN-LOGIN-012',
  name: '주소창에 /auth/sign_in 입력 후 이동 시 안내 없이 /home 화면으로 이동한다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 웹 = new 계정확인웹화면(page);
  const 화면 = new 로그인화면(page);
  const 안내 = new 설정메뉴(page);

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 웹.홈열기();
    await verify('작성 상자가 노출된다', await 웹.작성.입력칸.isVisible(), true, { blocker: true });
  });

  await test.step('주소창에 /auth/sign_in 입력 후 이동', async () => {
    await 화면.주소열기('/auth/sign_in');
    const 떴다 = await 웹.작성.입력칸.waitFor({ timeout: 10_000 }).then(() => true, () => false);
    const 없음 = await verify('안내 문구가 노출되지 않는다', await 안내.알림띠.isVisible(), false);
    const 이동 = await verify('/home 화면이 노출된다', 떴다 && 화면.경로() === '/home', true);
    await verify('안내 없이 /home 화면으로 이동한다', 없음 && 이동, true);
  });
});
