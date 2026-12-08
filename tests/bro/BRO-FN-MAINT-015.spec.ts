import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 점검끄기 } from './helpers/ops-api.helper.js';
import { 점검화면 } from './pages/maintenance.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-MAINT-015',
  name: '점검 켜기 체크 · 안내 칸에 301자 입력 후 API 로 저장 요청 시 "점검 안내 문구를 1~300자로 입력하세요" 문구가 응답 message 로 표시된다',
  platforms: ['desktop'],
  precondition: ['점검 꺼짐 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
    안내글자수: z.number().int().describe('안내 문구 글자 수 — 301 이상').default(301),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 점검화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.cleanup('점검 끄기', async () => {
    await 점검끄기(page);
  });
  await test.step('점검 화면 진입', async () => {
    await 화면.열기();
    await verify('저장 전 현재 상태 칩이 "운영 중"으로 표시된다', await 화면.상태칩글(), '운영 중', { blocker: true });
  });
  await test.step('점검 켜기 체크 · 안내 칸에 301자 입력 후 API 로 저장 요청', async () => {
    const 응답 = await page.request.put('/api/ops/maintenance', { data: { enabled: true, message: 'Q'.repeat(params.안내글자수), startsAt: null, endsAt: null, allowedAccountIds: [] } });
    const 몸 = (await 응답.json()) as { message?: string };
    await verify('"점검 안내 문구를 1~300자로 입력하세요" 문구가 응답 message 로 표시된다', 몸.message ?? '', '점검 안내 문구를 1~300자로 입력하세요');
  });
});
