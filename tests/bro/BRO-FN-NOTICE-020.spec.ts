import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글자채우기, 기기표시 } from './helpers/data.helper.js';
import { 표시로공지정리 } from './helpers/ops-prep.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';

export const spec = defineCase({
  tcId: 'BRO-FN-NOTICE-020',
  name: '공지 내용 칸에 1,001자 입력 후 API 로 저장 요청 시 "공지 내용을 1~1,000자로 입력하세요" 문구가 응답 message 로 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
    글자수: z.number().int().describe('공지 내용 글자 수 — 1001자 이상').default(1001),
  }),
  expected: z.object({
    응답문구: z.string().describe('응답 message').default('공지 내용을 1~1,000자로 입력하세요'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  const 표시 = `[QA] BRO-FN-NOTICE-020 ${await 기기표시(page)}`;
  await test.cleanup('[QA] 공지 지우기', async () => {
    await 표시로공지정리(page, 표시);
  });
  await test.step('공지 내용 칸에 1,001자 입력 후 API 로 저장 요청', async () => {
    const 응답 = await page.request.post('/api/ops/notices', { data: { ...{ title: 표시, body: 글자채우기(표시, params.글자수) }, startsAt: null, endsAt: null, enabled: true } });
    const 답 = (await 응답.json().catch(() => ({}))) as { message?: string };
    await verify('"공지 내용을 1~1,000자로 입력하세요" 문구가 응답 message 로 표시된다', 답.message ?? '', expected.응답문구);
  });
});
