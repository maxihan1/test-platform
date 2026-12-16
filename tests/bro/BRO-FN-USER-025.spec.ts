import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 계정번호, 제재걸기, 제재모두풀기, 제재목록, 제재풀기 } from './helpers/ops-api.helper.js';
import { 유저화면 } from './pages/users.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-USER-025',
  name: '유저 · 제재 화면 qa_player2 채팅 금지 등록 후 상세 패널 진입 시 제재 이력 첫 줄이 방금 건 채팅 금지로 표시된다',
  platforms: ['desktop'],
  precondition: ['qa_player2 정지 해제 이력 1건'],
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
  const 사유 = `[QA] BRO-FN-USER-025 ${표시}`;
  let 계정 = 0;
  await test.step('qa_player2 계정 정지 등록 후 해제', async () => {
    계정 = await 계정번호(page, 'qa_player2');
    const 번호 = await 제재걸기(page, 계정, 'SUSPEND', `${사유} 정지`);
    await 제재풀기(page, 번호, `${사유} 해제`);
    const 해제됨 = (await 제재목록(page, 계정)).find((s) => s.id === 번호)?.releasedAt ?? null;
    await verify('qa_player2 정지 줄이 해제 상태로 표시된다', 해제됨 !== null, true, { blocker: true });
  });
  await test.step('qa_player2 채팅 금지 등록 후 상세 패널 진입', async () => {
    await 제재걸기(page, 계정, 'CHAT_MUTE', `${사유} 채팅 금지`);
    await 화면.열기({ q: 'qa_player2', id: 계정 });
    await verify('제재 이력 첫 줄이 방금 건 채팅 금지로 표시된다', await 화면.첫이력칸글('사유'), `${사유} 채팅 금지`);
  });
});
