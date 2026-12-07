import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';

export const spec = defineCase({
  tcId: 'BRO-FN-GRANT-081',
  name: '운영 API 없는 지급 번호 99999999 로 회수 API 요청 시 "지급 건을 찾을 수 없습니다" 문구가 응답 message 로 표시된다',
  platforms: ['desktop', 'mobile'],
  techniques: ['동등 분할'],
  precondition: ['운영자 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.step('운영자 세션 API 요청', async () => {
    const 몸 = (await (await page.request.get('/api/session')).json()) as { operator?: unknown };
    await verify('세션 응답에 운영자가 표시된다', 몸.operator !== null && 몸.operator !== undefined, true, { blocker: true });
  });
  await test.step('없는 지급 번호 99999999 로 회수 API 요청', async () => {
    const 답 = await page.request.post('/api/ops/grants/99999999/recall', { data: { reason: '[QA] BRO-FN-GRANT-081 없는 지급' } });
    const 몸 = (await 답.json()) as { message?: string };
    await verify('"지급 건을 찾을 수 없습니다" 문구가 응답 message 로 표시된다', 몸.message ?? '', '지급 건을 찾을 수 없습니다');
  });
});
