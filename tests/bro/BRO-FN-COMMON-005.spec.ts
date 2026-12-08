import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 공지화면 } from './pages/notices.page.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 기록화면 } from './pages/logs.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-COMMON-005',
  name: '기록 화면 종류 [제재] 선택 후 다른 화면 이동 뒤 뒤로 가기 시 종류 선택 상자에 [제재]가 선택되고 메뉴가 제재인 줄만 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({
    종류: z.string().describe('선택된 종류').default('제재'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 기록화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.step('기록 화면 진입', async () => {
    await 화면.열기();
    await verify('기록 화면 [총 N건]이 노출된다', await 화면.총건수.isVisible(), true, { blocker: true });
  });
  await test.step('기록 화면 종류 [제재] 선택 후 다른 화면 이동 뒤 뒤로 가기', async () => {
    await 화면.종류선택('제재');
    await 화면.머리.메뉴('공지').click();
    await new 공지화면(page).그려질때까지();
    await 화면.뒤로가기();
    const 상자 = await verify('종류 선택 상자에 [제재]가 선택된다', await 화면.선택된종류(), expected.종류);
    const 메뉴 = await verify('표 [메뉴] 칸이 모두 제재로 표시된다', [...new Set(await 화면.열글('메뉴'))].join(', '), expected.종류);
    await verify('종류 선택 상자에 [제재]가 선택되고 메뉴가 제재인 줄만 표시된다', 상자 && 메뉴, true);
  });
});
