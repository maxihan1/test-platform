import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 계정번호, 제재모두풀기 } from './helpers/ops-api.helper.js';

export const spec = defineCase({
  tcId: 'BRO-FN-SANCTION-031',
  name: '운영툴 API 종류를 "BAN"으로 한 제재 등록 API 요청 시 "제재 종류는 SUSPEND 또는 CHAT_MUTE 입니다" 문구가 응답 message 로 표시된다',
  platforms: ['desktop'],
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
  await test.cleanup('qa_player2 제재 해제', async () => {
    await 제재모두풀기(page, await 계정번호(page, 'qa_player2'));
  });
  const 계정 = await 계정번호(page, 'qa_player2');
  await test.step('종류를 "BAN"으로 한 제재 등록 API 요청', async () => {
    const 응답 = await page.request.post(`/api/ops/users/${String(계정)}/sanctions`, { data: { type: 'BAN', reason: '[QA] BRO-FN-SANCTION-031 종류', endsAt: null } });
    const 몸 = (await 응답.json()) as { message?: string };
    await verify('"제재 종류는 SUSPEND 또는 CHAT_MUTE 입니다" 문구가 응답 message 로 표시된다', 몸.message ?? '', '제재 종류는 SUSPEND 또는 CHAT_MUTE 입니다');
  });
});
