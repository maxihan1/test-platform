import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인화면 } from './pages/login.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-LOGIN-012',
  name: '로그인 화면 맞는 아이디 · 비밀번호로 로그인 시 anyrpg_ops 쿠키가 httpOnly · SameSite=Strict · Secure · 만료 12시간으로 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['로그인 화면'],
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
  await test.step('맞는 아이디 · 비밀번호로 로그인', async () => {
    await 화면.입력(params.loginId ?? '', params.password ?? '');
    await 화면.로그인누르기();
    await 화면.떠난주소();
    const 쿠키 = await 화면.운영자쿠키();
    const 남은시간 = Math.round(((쿠키?.expires ?? 0) * 1000 - Date.now()) / 3_600_000);
    const 숨김 = await verify('anyrpg_ops 쿠키 httpOnly 가 켜짐으로 표시된다', 쿠키?.httpOnly ?? false, true);
    const 같은사이트 = await verify('anyrpg_ops 쿠키 SameSite 가 Strict 로 표시된다', 쿠키?.sameSite ?? '', 'Strict');
    const 보안 = await verify('anyrpg_ops 쿠키 Secure 가 켜짐으로 표시된다', 쿠키?.secure ?? false, true);
    const 만료 = await verify('anyrpg_ops 쿠키 만료가 12시간으로 표시된다', 남은시간, 12);
    await verify('anyrpg_ops 쿠키가 httpOnly · SameSite=Strict · Secure · 만료 12시간으로 표시된다', 숨김 && 같은사이트 && 보안 && 만료, true);
  });
});
