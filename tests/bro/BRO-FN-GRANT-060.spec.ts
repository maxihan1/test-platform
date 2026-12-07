import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 제목으로지급정리, 지급정리 } from './helpers/ops-api.helper.js';
import { 고유제목, 보낸지급모으기 } from './helpers/data.helper.js';
import { 지급화면 } from './pages/grants.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-GRANT-060',
  name: '지급 · 회수 화면 qa_player2 캐릭터에게 지급 시 그 지급 [받는 캐릭터]에 qa_player2 이름과 상태 칩이 한 줄로 표시된다',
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
  const 제목 = 고유제목('[QA] BRO-FN-GRANT-060');
  const 보냄 = 보낸지급모으기(page);
  await test.cleanup('[QA] 지급 회수', async () => {
    await 제목으로지급정리(page, 제목);
    await 지급정리(page, 보냄.번호들);
  });
  await test.step('지급 · 회수 화면 진입', async () => {
    await 화면.열기();
    await verify('[지급 · 회수] 화면 제목이 노출된다', await 화면.제목.isVisible(), true, { blocker: true });
  });
  await test.step('qa_player2 캐릭터에게 지급', async () => {
    await 화면.폼채우기({ 캐릭터: 'qa_player2', 아이템: [{ 이름: '체력 물약', 수량: 1 }], 제목, 사유: '[QA] 받는 캐릭터 칸' });
    await 화면.폼보내기();
    const 줄 = 화면.이력줄(제목).first();
    const 이름 = await verify('그 지급 [받는 캐릭터]에 qa_player2 이름이 표시된다', (await 화면.줄칸글(줄, '받는 캐릭터')).startsWith('qa_player2 '), true);
    const 한줄 = await verify('qa_player2 이름과 상태 칩이 한 줄에 표시된다', 이름 ? await 화면.이름칩한줄인가(줄) : false, true);
    await verify('그 지급 [받는 캐릭터]에 qa_player2 이름과 상태 칩이 한 줄로 표시된다', 이름 && 한줄, true);
  });
});
