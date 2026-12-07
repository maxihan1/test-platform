import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 계정번호, 제재걸기, 제재모두풀기 } from './helpers/ops-api.helper.js';
import { 유저화면 } from './pages/users.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-USER-006',
  name: '유저 · 제재 화면 qa_player2 계정에 채팅 금지 등록 시 qa_player2 줄 상태 칩에 "정지"와 "채팅 금지"가 나란히 표시된다',
  platforms: ['desktop'],
  precondition: ['[qa_player2 정지] 등록 후'],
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
  await test.step('qa_player2 계정 정지 등록 후 유저 · 제재 화면 진입', async () => {
    await 제재걸기(page, await 계정번호(page, 'qa_player2'), 'SUSPEND', '[QA] BRO-FN-USER-006 정지');
    await 화면.열기({ q: 'qa_player2' });
    await verify('[정지 해제] 버튼이 있는 qa_player2 줄이 표시된다', await 화면.줄버튼('qa_player2', '정지 해제').isVisible(), true, { blocker: true });
  });
  await test.step('qa_player2 계정에 채팅 금지 등록', async () => {
    await 화면.창열기(화면.줄버튼('qa_player2', '채팅 금지'), 'qa_player2 채팅 금지');
    await 화면.사유넣기('[QA] BRO-FN-USER-006 채팅 금지');
    await 화면.창버튼누르고다시그려질때까지('채팅 금지');
    await verify('qa_player2 줄 상태 칩에 "정지"와 "채팅 금지"가 나란히 표시된다', await 화면.유저칸글('qa_player2', '상태'), '정지 채팅 금지');
  });
});
