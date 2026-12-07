import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글자만들기 } from './helpers/account.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ME-001',
  name: "password 7자로 POST /api/v1/accounts 호출 시 응답 코드가 422 이고 details.password 에 ERR_TOO_SHORT 가 반환된다",
  apiDoc: 1,
  held: '보류 — write:accounts 범위 앱 토큰',
  precondition: ["앱 토큰 보유"],
  params: z.object({
    암호길이: z.number().int().describe('가입 비밀번호 글자 수 — 1~7').default(7),
  }),
  expected: null,
  techniques: ['경계값 분석'],
});

test(spec, async ({ api, params }) => {
  await test.step("password 7자로 POST /api/v1/accounts 호출", async () => {
    const 아이디 = `qa_${Date.now().toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`;
    const 응답 = await api('Mastodon 앱').post('/api/v1/accounts', {
      data: { username: 아이디, email: `${아이디}@example.com`, password: 글자만들기(params.암호길이, 'a'), agreement: true, locale: 'ko' },
    });
    const 몸 = (await 응답.json()) as { details?: { password?: { error?: string }[] } };
    const 코드 = await verify('가입 응답 코드가 422 로 반환된다', 응답.status(), 422);
    const 오류 = await verify('details.password 에 ERR_TOO_SHORT 가 반환된다', (몸.details?.password ?? []).some((항목) => 항목.error === 'ERR_TOO_SHORT'), true);
    await verify("응답 코드가 422 이고 details.password 에 ERR_TOO_SHORT 가 반환된다", 코드 && 오류, true);
  });
});
