import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 계정번호, 제재걸기, 제재모두풀기 } from './helpers/ops-api.helper.js';
import { 유저화면 } from './pages/users.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-USER-008',
  name: '유저 · 제재 검색 칸에 "qa_player2" 입력 시 qa_player2 줄에 [채팅 금지 해제] 버튼이 노출된다',
  platforms: ['desktop'],
  precondition: ['qa_player2 계정 채팅 금지 적용 중'],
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
  await test.step('qa_player2 계정 채팅 금지 등록 후 유저 · 제재 화면 진입', async () => {
    await 제재걸기(page, await 계정번호(page, 'qa_player2'), 'CHAT_MUTE', '[QA] BRO-FN-USER-008 채팅 금지');
    await 화면.열기();
    await verify('유저 표가 노출된다', await 화면.유저표.isVisible(), true, { blocker: true });
  });
  await test.step('유저 · 제재 검색 칸에 "qa_player2" 입력', async () => {
    await 화면.검색('qa_player2');
    await verify('qa_player2 줄에 [채팅 금지 해제] 버튼이 노출된다', await 화면.줄버튼('qa_player2', '채팅 금지 해제').isVisible(), true);
  });
});
