import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 적용중제재수 } from './helpers/ops-query.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 계정번호, 제재걸기, 제재모두풀기 } from './helpers/ops-api.helper.js';

export const spec = defineCase({
  tcId: 'BRO-FN-SANCTION-025',
  name: '운영툴 API 해제 사유 칸에 201자 입력 후 API 로 저장 요청 시 "해제 사유를 1~200자로 입력하세요" 문구가 응답 message 로 표시된다',
  platforms: ['desktop'],
  precondition: ['qa_player2 계정 정지 적용 중'],
  techniques: ['경계값 분석'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
    해제사유글자수: z.number().int().describe('해제 사유 글자 수 — 201자 이상').default(201),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.cleanup('qa_player2 제재 해제', async () => {
    await 제재모두풀기(page, await 계정번호(page, 'qa_player2'));
  });
  let 번호 = 0;
  let 계정 = 0;
  await test.step('qa_player2 계정 정지 등록', async () => {
    계정 = await 계정번호(page, 'qa_player2');
    번호 = await 제재걸기(page, 계정, 'SUSPEND', '[QA] BRO-FN-SANCTION-025 정지');
    await verify('qa_player2 정지 적용 중 제재가 1건 표시된다', await 적용중제재수(page, 계정, 'SUSPEND'), 1, { blocker: true });
  });
  await test.step('해제 사유 칸에 201자 입력 후 API 로 저장 요청', async () => {
    const 해제사유 = `[QA] BRO-FN-SANCTION-025 ${'가'.repeat(params.해제사유글자수)}`.slice(0, params.해제사유글자수);
    const 응답 = await page.request.post(`/api/ops/sanctions/${String(번호)}/release`, { data: { reason: 해제사유 } });
    const 몸 = (await 응답.json()) as { message?: string };
    await verify('"해제 사유를 1~200자로 입력하세요" 문구가 응답 message 로 표시된다', 몸.message ?? '', '해제 사유를 1~200자로 입력하세요');
  });
});
