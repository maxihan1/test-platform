import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 기록화면 } from './pages/logs.page.js';

export const spec = defineCase({
  tcId: 'BRO-UI-LOG-001',
  name: '[수정] · [삭제] 버튼이 노출되지 않는다',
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
    const 수정 = await verify('[수정] 버튼이 노출되지 않는다', await 화면.수정버튼.first().isVisible(), false);
    const 삭제 = await verify('[삭제] 버튼이 노출되지 않는다', await 화면.삭제버튼.first().isVisible(), false);
    await verify('[수정] · [삭제] 버튼이 노출되지 않는다', 수정 && 삭제, true);
  });
});
