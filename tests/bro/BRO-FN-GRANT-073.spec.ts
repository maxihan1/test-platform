import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 제목으로지급정리, 지급보내기, 지급정리, 캐릭터번호 } from './helpers/ops-api.helper.js';
import { 고유제목, 보낸지급모으기 } from './helpers/data.helper.js';
import { 지급화면 } from './pages/grants.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-GRANT-073',
  name: '지급 · 회수 화면 안 받은 지급 회수 시 그 지급 받는 캐릭터 상태 칩이 "회수"로 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['qa_player2 캐릭터에게 보낸 안 받음 지급 1건'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 지급화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  const 제목 = 고유제목('[QA] BRO-FN-GRANT-073');
  const 보냄 = 보낸지급모으기(page);
  await test.cleanup('[QA] 지급 회수', async () => {
    await 제목으로지급정리(page, 제목);
    await 지급정리(page, 보냄.번호들);
  });
  let 번호 = 0;
  await test.step('qa_player2 캐릭터에게 지급 1건 API 로 보낸 후 지급 · 회수 화면 진입', async () => {
    번호 = await 지급보내기(page, { characterIds: [await 캐릭터번호(page, 'qa_player2')], subject: 제목, items: [{ itemName: '체력 물약', quantity: 1 }], reason: '[QA] 회수 상태 칩' });
    await 화면.열기();
    await verify('그 지급 줄이 [회수] 버튼과 함께 표시된다', await 화면.회수버튼(화면.이력줄번호(번호)).isVisible(), true, { blocker: true });
  });
  await test.step('그 지급 회수', async () => {
    const 줄 = 화면.이력줄번호(번호);
    await 화면.회수창열기(줄);
    await 화면.회수하기('[QA] 회수 상태 칩');
    await 화면.회수버튼(줄).waitFor({ state: 'detached', timeout: 10_000 }).then(() => undefined, () => undefined);
    const 칸 = await 화면.줄칸글(줄, '받는 캐릭터');
    await verify('그 지급 받는 캐릭터 상태 칩이 "회수"로 표시된다', 칸.replace(/^qa_player2\s+/, ''), '회수');
  });
});
