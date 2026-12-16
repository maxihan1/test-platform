import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 계정번호, 제재걸기, 제재모두풀기 } from './helpers/ops-api.helper.js';
import { 유저화면 } from './pages/users.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-USER-034',
  name: '유저 · 제재 화면 정지 · 채팅 금지 등록 후 상세 패널 진입 시 제재 이력 [종류] 칩이 "정지"와 "채팅 금지"로 표시된다',
  platforms: ['desktop'],
  precondition: ['qa_player2 정지 · 채팅 금지 없음'],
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
  const 표시 = Date.now().toString(36);
  const 사유 = `[QA] BRO-FN-USER-034 ${표시}`;
  let 계정 = 0;
  await test.step('유저 · 제재 화면 진입', async () => {
    계정 = await 계정번호(page, 'qa_player2');
    await 화면.열기({ q: 'qa_player2' });
    await verify('qa_player2 줄에 [정지] 버튼이 노출된다', await 화면.줄버튼('qa_player2', '정지').isVisible(), true, { blocker: true });
    await verify('qa_player2 줄에 [채팅 금지] 버튼이 노출된다', await 화면.줄버튼('qa_player2', '채팅 금지').isVisible(), true, { blocker: true });
  });
  await test.step('정지 · 채팅 금지 등록 후 상세 패널 진입', async () => {
    await 제재걸기(page, 계정, 'SUSPEND', `${사유} 정지`);
    await 제재걸기(page, 계정, 'CHAT_MUTE', `${사유} 채팅 금지`);
    await 화면.열기({ q: 'qa_player2', id: 계정 });
    const 정지 = await verify('정지 줄 [종류] 칩이 "정지"로 표시된다', await 화면.이력칸글(`${사유} 정지`, '종류'), '정지');
    const 채팅 = await verify('채팅 금지 줄 [종류] 칩이 "채팅 금지"로 표시된다', await 화면.이력칸글(`${사유} 채팅 금지`, '종류'), '채팅 금지');
    await verify('제재 이력 [종류] 칩이 "정지"와 "채팅 금지"로 표시된다', 정지 && 채팅, true);
  });
});
