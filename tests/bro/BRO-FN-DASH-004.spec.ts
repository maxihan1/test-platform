import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 계정번호, 제재걸기, 제재모두풀기 } from './helpers/ops-api.helper.js';
import { 대시보드화면 } from './pages/dashboard.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-DASH-004',
  name: '대시보드 qa_player2 계정 채팅 금지 후 진입 시 [채팅 금지 계정] 카드 숫자가 1 늘어 표시된다',
  platforms: ['desktop'],
  precondition: ['운영자 로그인 상태', 'qa_player2 계정 채팅 금지 없음'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({
    늘어난수: z.number().describe('채팅 금지 뒤 늘어난 카드 숫자').default(1),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 대시보드화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.cleanup('qa_player2 제재 해제', async () => {
    await 제재모두풀기(page, await 계정번호(page, 'qa_player2'));
  });
  let 전 = 0;
  await test.step('대시보드 진입', async () => {
    await 화면.열기();
    await verify('[채팅 금지 계정] 카드가 노출된다', await 화면.카드('채팅 금지 계정').isVisible(), true, { blocker: true });
    전 = await 화면.숫자읽기('채팅 금지 계정');
  });
  await test.step('qa_player2 계정 채팅 금지 후 대시보드 진입', async () => {
    await 제재걸기(page, await 계정번호(page, 'qa_player2'), 'CHAT_MUTE', '[QA] BRO-FN-DASH-004 채팅 금지 숫자');
    await 화면.열기();
    await verify('[채팅 금지 계정] 카드 숫자가 1 늘어 표시된다', (await 화면.숫자읽기('채팅 금지 계정')) - 전, expected.늘어난수);
  });
});
