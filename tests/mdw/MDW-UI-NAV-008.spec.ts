import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내번호 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 홈화면 } from './pages/home.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-NAV-008',
  name: '"검색하거나 URL 붙여넣기" 입력칸과 표시 이름 · @핸들이 든 프로필 카드가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 홈 = new 홈화면(page);

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await verify('로그인 계정 번호가 확인된다', (await 내번호(page)).length > 0, true, { blocker: true });
  });

  await test.step('[홈] 화면 진입', async () => {
    await 홈.열기();
    const 검색칸 = await verify('"검색하거나 URL 붙여넣기" 입력칸이 노출된다', await 홈.메뉴.검색칸.isVisible(), true);
    const 카드 = await verify('표시 이름 · @핸들이 든 프로필 카드가 노출된다', await 홈.프로필카드.isVisible(), true);
    await verify('"검색하거나 URL 붙여넣기" 입력칸과 표시 이름 · @핸들이 든 프로필 카드가 노출된다', 검색칸 && 카드, true);
  });
});
