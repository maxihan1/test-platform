import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 기록화면 } from './pages/logs.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-LOG-005',
  name: '기록 검색 칸에 운영자 아이디 입력 시 "기록이 없습니다" 문구가 노출되지 않고 줄이 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태'],
  techniques: ['경계값 분석'],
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
  await test.step('기록 검색 칸에 운영자 아이디 입력', async () => {
    await 화면.검색(params.loginId ?? '');
    const 빈글 = await verify('"기록이 없습니다" 문구가 노출되지 않는다', await 화면.빈글.isVisible(), false);
    const 줄 = await verify('줄이 표시된다', (await 화면.표읽기()).length > 0, true);
    await verify('"기록이 없습니다" 문구가 노출되지 않고 줄이 표시된다', 빈글 && 줄, true);
  });
});
