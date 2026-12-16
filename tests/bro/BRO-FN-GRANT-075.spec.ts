import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 제목으로지급정리, 지급보내기, 지급정리, 지급회수, 캐릭터번호 } from './helpers/ops-api.helper.js';
import { 고유제목, 보낸지급모으기 } from './helpers/data.helper.js';

export const spec = defineCase({
  tcId: 'BRO-FN-GRANT-075',
  name: '운영 API 회수한 지급 회수 API 다시 요청 시 "이미 회수한 지급 건입니다" 문구가 응답 message 로 표시된다',
  platforms: ['desktop', 'mobile'],
  techniques: ['동등 분할'],
  precondition: ['회수한 지급 1건'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  const 제목 = 고유제목('[QA] BRO-FN-GRANT-075');
  const 보냄 = 보낸지급모으기(page);
  await test.cleanup('[QA] 지급 회수', async () => {
    await 제목으로지급정리(page, 제목);
    await 지급정리(page, 보냄.번호들);
  });
  let 번호 = 0;
  await test.step('qa_player2 캐릭터에게 지급 1건 API 로 보낸 후 회수', async () => {
    번호 = await 지급보내기(page, { characterIds: [await 캐릭터번호(page, 'qa_player2')], subject: 제목, items: [{ itemName: '체력 물약', quantity: 1 }], reason: '[QA] 다시 회수' });
    const 결과 = await 지급회수(page, 번호, '[QA] 첫 회수');
    await verify('그 지급 회수 결과가 1건으로 표시된다', 결과.recalled, 1, { blocker: true });
  });
  await test.step('그 지급 회수 API 다시 요청', async () => {
    const 답 = await page.request.post(`/api/ops/grants/${String(번호)}/recall`, { data: { reason: '[QA] 다시 회수' } });
    const 몸 = (await 답.json()) as { message?: string };
    await verify('"이미 회수한 지급 건입니다" 문구가 응답 message 로 표시된다', 몸.message ?? '', '이미 회수한 지급 건입니다');
  });
});
