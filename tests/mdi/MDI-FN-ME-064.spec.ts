import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 본문읽기, 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ME-064',
  name: "이메일을 확인한 계정의 토큰으로 POST /api/v1/emails/confirmations 호출 시 응답 코드가 403 이고 error 가 \"This method is only available while the e-mail is awaiting confirmation\" 로 반환된다",
  apiDoc: 1,
  precondition: ["가입한 앱의 토큰 보유"],
  params: z.object({
    joinedPassword: z.string().describe('가입한 앱의 토큰').optional().meta({ secret: true, account: '가입한 앱의 토큰' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  await test.step("이메일을 확인한 계정의 토큰으로 POST /api/v1/emails/confirmations 호출", async () => {
    const 응답 = await request.post('/api/v1/emails/confirmations', { headers: 인증머리(params.joinedPassword) });
    const 코드 = await verify('응답 코드가 403 으로 반환된다', 응답.status(), 403);
    const 오류 = await verify('응답의 error 가 "This method is only available while the e-mail is awaiting confirmation" 로 반환된다', (await 본문읽기(응답)).error, 'This method is only available while the e-mail is awaiting confirmation');
    await verify("응답 코드가 403 이고 error 가 \"This method is only available while the e-mail is awaiting confirmation\" 로 반환된다", 코드 && 오류, true);
  });
});
