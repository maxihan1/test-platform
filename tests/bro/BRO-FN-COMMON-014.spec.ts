import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 유저화면 } from './pages/users.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-COMMON-014',
  name: '유저 · 제재 화면 유저 표 2쪽에서 새로 고침 시 쪽 표시가 "1 / N"으로 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['유저 표 2쪽'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 유저화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.step('유저 · 제재 화면 진입 후 [다음] 버튼 선택', async () => {
    await 화면.열기();
    await 화면.다음누르기();
    await verify('유저 표 2쪽이 표시된다', /^2 \/ \d+$/.test(await 화면.쪽.쪽표시.innerText()), true, { blocker: true });
  });
  await test.step('새로 고침', async () => {
    await 화면.다시불러오기();
    await verify('쪽 표시가 "1 / N"으로 표시된다', /^1 \/ \d+$/.test(await 화면.쪽.쪽표시.innerText()), true);
  });
});
