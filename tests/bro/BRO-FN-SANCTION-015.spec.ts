import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 계정번호, 제재걸기, 제재모두풀기, 제재풀기 } from './helpers/ops-api.helper.js';
import { 유저화면 } from './pages/users.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-SANCTION-015',
  name: '유저 · 제재 화면 API 로 정지 해제 후 표의 [정지 해제] 선택 시 사유 창이 노출되지 않고 qa_player2 줄에 [정지] 버튼이 노출된다',
  platforms: ['desktop'],
  precondition: ['유저 표에 qa_player2 [정지 해제] 버튼 노출'],
  techniques: ['동등 분할'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 유저화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.cleanup('qa_player2 제재 해제', async () => {
    await 제재모두풀기(page, await 계정번호(page, 'qa_player2'));
  });
  let 번호 = 0;
  await test.step('qa_player2 계정 정지 등록 후 유저 · 제재 화면 진입', async () => {
    번호 = await 제재걸기(page, await 계정번호(page, 'qa_player2'), 'SUSPEND', '[QA] BRO-FN-SANCTION-015 정지');
    await 화면.열기({ q: 'qa_player2' });
    await verify('유저 표에 qa_player2 [정지 해제] 버튼이 노출된다', await 화면.줄버튼('qa_player2', '정지 해제').isVisible(), true, { blocker: true });
  });
  await test.step('API 로 정지 해제 후 표의 [정지 해제] 선택', async () => {
    await 제재풀기(page, 번호, '[QA] BRO-FN-SANCTION-015 먼저 해제');
    await 화면.해제버튼누르고다시그려질때까지(화면.줄버튼('qa_player2', '정지 해제'));
    const 창 = await verify('사유 창이 노출되지 않는다', await 화면.제재창('정지 해제').isVisible(), false);
    const 정지 = await verify('qa_player2 줄에 [정지] 버튼이 노출된다', await 화면.줄버튼('qa_player2', '정지').isVisible(), true);
    await verify('사유 창이 노출되지 않고 qa_player2 줄에 [정지] 버튼이 노출된다', 창 && 정지, true);
  });
});
