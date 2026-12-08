import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 기록화면 } from './pages/logs.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-COMMON-004',
  name: '기록 화면 [아이템 흐름] 탭 선택 후 새로 고침 시 [아이템 흐름] 탭이 선택된 채 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

test(spec, async ({ page, params }) => {
  const 화면 = new 기록화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.step('기록 화면 진입', async () => {
    await 화면.열기();
    await verify('기록 화면 [총 N건]이 노출된다', await 화면.총건수.isVisible(), true, { blocker: true });
  });
  await test.step('기록 화면 [아이템 흐름] 탭 선택 후 새로 고침', async () => {
    await 화면.탭선택('아이템 흐름');
    await 화면.새로고침();
    await verify('[아이템 흐름] 탭이 선택된 채 표시된다', await 화면.아이템흐름탭.getAttribute('aria-selected'), 'true');
  });
});
