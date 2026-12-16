import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 제목으로지급정리, 지급보내기, 지급정리, 캐릭터번호 } from './helpers/ops-api.helper.js';
import { 고유제목, 글자채우기, 보낸지급모으기 } from './helpers/data.helper.js';
import { 지급읽기 } from './helpers/ops-query.helper.js';

export const spec = defineCase({
  tcId: 'BRO-FN-GRANT-079',
  name: '운영 API 회수 사유 칸에 201자 입력 후 API 로 저장 요청 시 "회수 사유를 1~200자로 입력하세요" 문구가 응답 message 로 표시된다',
  platforms: ['desktop', 'mobile'],
  techniques: ['경계값 분석'],
  precondition: ['qa_player2 캐릭터에게 보낸 안 받음 지급 1건'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
    회수사유글자수: z.number().int().describe('회수 사유 글자 수 — 201~400').default(201),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  const 제목 = 고유제목('[QA] BRO-FN-GRANT-079');
  const 보냄 = 보낸지급모으기(page);
  await test.cleanup('[QA] 지급 회수', async () => {
    await 제목으로지급정리(page, 제목);
    await 지급정리(page, 보냄.번호들);
  });
  let 번호 = 0;
  await test.step('qa_player2 캐릭터에게 지급 1건 API 로 보내기', async () => {
    번호 = await 지급보내기(page, { characterIds: [await 캐릭터번호(page, 'qa_player2')], subject: 제목, items: [{ itemName: '체력 물약', quantity: 1 }], reason: '[QA] 회수 사유 201자' });
    await verify('그 지급 받는 캐릭터 상태가 SENT 로 표시된다', (await 지급읽기(page, 번호)).mails[0]?.status ?? '', 'SENT', { blocker: true });
  });
  await test.step('회수 사유 칸에 201자 입력 후 API 로 저장 요청', async () => {
    const 답 = await page.request.post(`/api/ops/grants/${String(번호)}/recall`, { data: { reason: 글자채우기('[QA] 회수 사유 ', params.회수사유글자수) } });
    const 몸 = (await 답.json()) as { message?: string };
    await verify('"회수 사유를 1~200자로 입력하세요" 문구가 응답 message 로 표시된다', 몸.message ?? '', '회수 사유를 1~200자로 입력하세요');
  });
});
