import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 캐릭터번호 } from './helpers/ops-api.helper.js';
import { 지급화면 } from './pages/grants.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-GRANT-008',
  name: '지급 · 회수 화면 받는 캐릭터 칸에 "qa_player2" 입력 후 후보 선택 시 받는 캐릭터에 "qa_player2 #<번호>" 칩이 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 지급화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  let 번호 = 0;
  await test.step('지급 · 회수 화면 진입', async () => {
    await 화면.열기();
    번호 = await 캐릭터번호(page, 'qa_player2');
    await verify('[지급 · 회수] 화면 제목이 노출된다', await 화면.제목.isVisible(), true, { blocker: true });
  });
  await test.step('받는 캐릭터 칸에 "qa_player2" 입력 후 후보 선택', async () => {
    await 화면.캐릭터고르기('qa_player2');
    await verify('받는 캐릭터에 "qa_player2 #<번호>" 칩이 표시된다', await 화면.칩글('qa_player2'), `qa_player2 #${String(번호)}`);
  });
});
