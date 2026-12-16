import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';

export const spec = defineCase({
  tcId: 'BRO-FN-SANCTION-028',
  name: '운영툴 API 없는 제재 번호 99999999 로 해제 API 요청 시 "제재를 찾을 수 없습니다" 문구가 응답 message 로 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.step('없는 제재 번호 99999999 로 해제 API 요청', async () => {
    const 응답 = await page.request.post('/api/ops/sanctions/99999999/release', { data: { reason: '[QA] BRO-FN-SANCTION-028 없는 번호' } });
    const 몸 = (await 응답.json()) as { message?: string };
    await verify('"제재를 찾을 수 없습니다" 문구가 응답 message 로 표시된다', 몸.message ?? '', '제재를 찾을 수 없습니다');
  });
});
