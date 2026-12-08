import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 기록화면 } from './pages/logs.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-COMMON-018',
  name: '기록 화면 진입 시 [총 N건] 숫자가 세 자리마다 쉼표로 표시된다',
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
    const 글 = (await 화면.총건수.innerText()).trim();
    const 숫자 = 글.replace(/[^\d]/g, '');
    await verify('[총 N건] 숫자가 네 자리 이상으로 표시된다', 숫자.length >= 4, true, { blocker: true });
    await verify('[총 N건] 숫자가 세 자리마다 쉼표로 표시된다', 글, `총 ${숫자.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}건`);
  });
});
