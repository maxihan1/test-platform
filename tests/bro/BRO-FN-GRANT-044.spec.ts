import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 제목으로지급정리, 지급정리 } from './helpers/ops-api.helper.js';
import { 고유제목, 보낸지급모으기 } from './helpers/data.helper.js';
import { 지급화면 } from './pages/grants.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-GRANT-044',
  name: '지급 · 회수 화면 아이템 · 골드 비운 채 지급 보내기 시 "아이템이나 재화를 하나 이상 넣으세요" 문구가 토스트로 노출된다',
  platforms: ['desktop', 'mobile'],
  techniques: ['동등 분할'],
  precondition: ['qa_player2 캐릭터 · 아이템 · 골드 비움 · 제목 · 사유 입력'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 지급화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  const 제목 = 고유제목('[QA] BRO-FN-GRANT-044');
  const 보냄 = 보낸지급모으기(page);
  await test.cleanup('[QA] 지급 회수', async () => {
    await 제목으로지급정리(page, 제목);
    await 지급정리(page, 보냄.번호들);
  });
  await test.step('지급 · 회수 화면 진입', async () => {
    await 화면.열기();
    await verify('[지급 · 회수] 화면 제목이 노출된다', await 화면.제목.isVisible(), true, { blocker: true });
  });
  await test.step('qa_player2 캐릭터 · 제목 · 사유 입력', async () => {
    await 화면.폼채우기({ 캐릭터: 'qa_player2', 제목, 사유: '[QA] 내용 없는 지급' });
    await verify('받는 캐릭터에 qa_player2 칩이 노출된다', await 화면.칩('qa_player2').isVisible(), true, { blocker: true });
  });
  await test.step('지급 보내기', async () => {
    await 화면.폼보내기();
    await verify('"아이템이나 재화를 하나 이상 넣으세요" 문구가 토스트로 노출된다', await 화면.토스트글(), '아이템이나 재화를 하나 이상 넣으세요');
  });
});
