import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 제목으로지급정리, 지급정리 } from './helpers/ops-api.helper.js';
import { 고유제목, 보낸지급모으기 } from './helpers/data.helper.js';
import { 지급화면 } from './pages/grants.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-GRANT-024',
  name: '지급 · 회수 화면 두 줄에 체력 물약 1개씩 넣고 지급 보내기 시 지급 성공 토스트가 노출되고 지급 이력에 그 지급이 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['qa_player2 캐릭터 · 두 줄에 체력 물약 1개씩'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 지급화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  const 제목 = 고유제목('[QA] BRO-FN-GRANT-024');
  const 보냄 = 보낸지급모으기(page);
  await test.cleanup('[QA] 지급 회수', async () => {
    await 제목으로지급정리(page, 제목);
    await 지급정리(page, 보냄.번호들);
  });
  await test.step('지급 · 회수 화면 진입', async () => {
    await 화면.열기();
    await verify('[지급 · 회수] 화면 제목이 노출된다', await 화면.제목.isVisible(), true, { blocker: true });
  });
  await test.step('qa_player2 캐릭터 · 두 줄에 체력 물약 1개씩 입력', async () => {
    await 화면.폼채우기({ 캐릭터: 'qa_player2', 아이템: [{ 이름: '체력 물약', 수량: 1 }, { 이름: '체력 물약', 수량: 1 }], 제목, 사유: '[QA] 같은 아이템 두 줄' });
    await verify('받는 캐릭터에 qa_player2 칩이 노출된다', await 화면.칩('qa_player2').isVisible(), true, { blocker: true });
  });
  await test.step('지급 보내기', async () => {
    await 화면.폼보내기();
    const 글 = await 화면.토스트글();
    const 토스트 = await verify('두 줄 지급 성공 토스트가 노출된다', /^지급 #\d+ 우편을 \d+명에게 보냈습니다$/.test(글), true);
    const 이력 = await verify('지급 이력에 그 지급이 표시된다', await 화면.이력줄(제목).first().waitFor({ timeout: 10_000 }).then(() => true, () => false), true);
    await verify('지급 성공 토스트가 노출되고 지급 이력에 그 지급이 표시된다', 토스트 && 이력, true);
  });
});
