import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 제목으로지급정리, 지급정리 } from './helpers/ops-api.helper.js';
import { 고유제목, 보낸지급모으기 } from './helpers/data.helper.js';
import { 지급화면 } from './pages/grants.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-GRANT-018',
  name: '지급 · 회수 화면 지급 보내기 직후 새로 고침 시 지급 이력에 "[QA] 새로고침" 지급이 1건 표시된다',
  platforms: ['desktop', 'mobile'],
  techniques: ['오류 추정'],
  precondition: ['qa_player2 캐릭터 · 체력 물약 · 제목 "[QA] 새로고침" · 사유 입력'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 지급화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  const 제목 = 고유제목('[QA] 새로고침 BRO-FN-GRANT-018');
  const 보냄 = 보낸지급모으기(page);
  await test.cleanup('[QA] 지급 회수', async () => {
    await 제목으로지급정리(page, 제목);
    await 지급정리(page, 보냄.번호들);
  });
  await test.step('지급 · 회수 화면 진입', async () => {
    await 화면.열기();
    await verify('[지급 · 회수] 화면 제목이 노출된다', await 화면.제목.isVisible(), true, { blocker: true });
  });
  await test.step('qa_player2 캐릭터 · 체력 물약 · 제목 "[QA] 새로고침" · 사유 입력', async () => {
    await 화면.폼채우기({ 캐릭터: 'qa_player2', 아이템: [{ 이름: '체력 물약', 수량: 1 }], 제목, 사유: '[QA] 새로고침' });
    await verify('받는 캐릭터에 qa_player2 칩이 노출된다', await 화면.칩('qa_player2').isVisible(), true, { blocker: true });
  });
  await test.step('지급 보내기 직후 새로 고침', async () => {
    const 응답 = page.waitForResponse((r) => r.request().method() === 'POST' && new URL(r.url()).pathname === '/api/ops/grants');
    await 화면.폼보내기();
    await 응답;
    await 화면.새로고침();
    await 화면.이력줄(제목).first().waitFor({ timeout: 10_000 }).then(() => undefined, () => undefined);
    await verify('지급 이력에 "[QA] 새로고침" 지급이 1건 표시된다', await 화면.이력줄(제목).count(), 1);
  });
});
