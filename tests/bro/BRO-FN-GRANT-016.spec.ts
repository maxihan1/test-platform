import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 제목으로지급정리, 지급정리 } from './helpers/ops-api.helper.js';
import { 보낸지급모으기 } from './helpers/data.helper.js';
import { 지급화면 } from './pages/grants.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-GRANT-016',
  name: '지급 · 회수 화면 아이템 · 골드 비운 채 [보내기] 선택 시 확인 창 문구에 "(내용 없음)"이 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['qa_player2 캐릭터 · 아이템 · 골드 비움 · 제목 "[QA] 내용 없음"'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 지급화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  const 보냄 = 보낸지급모으기(page);
  await test.cleanup('[QA] 지급 회수', async () => {
    await 제목으로지급정리(page, '[QA] 내용 없음');
    await 지급정리(page, 보냄.번호들);
  });
  await test.step('지급 · 회수 화면 진입', async () => {
    await 화면.열기();
    await verify('[지급 · 회수] 화면 제목이 노출된다', await 화면.제목.isVisible(), true, { blocker: true });
  });
  await test.step('qa_player2 캐릭터 · 제목 "[QA] 내용 없음" 입력', async () => {
    await 화면.폼채우기({ 캐릭터: 'qa_player2', 제목: '[QA] 내용 없음' });
    await verify('받는 캐릭터에 qa_player2 칩이 노출된다', await 화면.칩('qa_player2').isVisible(), true, { blocker: true });
  });
  await test.step('[보내기] 선택', async () => {
    await 화면.보내기누르기();
    const 문구 = (await 화면.창.본문.innerText()).trim();
    await verify('확인 창 문구에 "(내용 없음)"이 표시된다', 문구.includes('(내용 없음)'), true);
    await 화면.창닫기();
  });
});
