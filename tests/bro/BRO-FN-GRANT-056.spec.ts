import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 제목으로지급정리, 지급정리, 캐릭터번호 } from './helpers/ops-api.helper.js';
import { 고유제목, 글자채우기, 보낸지급모으기 } from './helpers/data.helper.js';

export const spec = defineCase({
  tcId: 'BRO-FN-GRANT-056',
  name: '운영 API 지급 사유 칸에 201자 입력 후 API 로 저장 요청 시 "지급 사유를 1~200자로 입력하세요" 문구가 응답 message 로 표시된다',
  platforms: ['desktop', 'mobile'],
  techniques: ['경계값 분석'],
  precondition: ['운영자 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
    사유글자수: z.number().int().describe('지급 사유 글자 수 — 201~400').default(201),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  const 제목 = 고유제목('[QA] BRO-FN-GRANT-056');
  const 보냄 = 보낸지급모으기(page);
  await test.cleanup('[QA] 지급 회수', async () => {
    await 제목으로지급정리(page, 제목);
    await 지급정리(page, 보냄.번호들);
  });
  await test.step('운영자 세션 API 요청', async () => {
    const 몸 = (await (await page.request.get('/api/session')).json()) as { operator?: unknown };
    await verify('세션 응답에 운영자가 표시된다', 몸.operator !== null && 몸.operator !== undefined, true, { blocker: true });
  });
  await test.step('지급 사유 칸에 201자 입력 후 API 로 저장 요청', async () => {
    const 답 = await page.request.post('/api/ops/grants', { data: { characterIds: [await 캐릭터번호(page, 'qa_player2')], subject: 제목, body: '', items: [{ itemName: '체력 물약', quantity: 1 }], currencyAmount: 0, reason: 글자채우기('[QA] 사유 ', params.사유글자수) } });
    const 몸 = (await 답.json()) as { message?: string };
    await verify('"지급 사유를 1~200자로 입력하세요" 문구가 응답 message 로 표시된다', 몸.message ?? '', '지급 사유를 1~200자로 입력하세요');
  });
});
