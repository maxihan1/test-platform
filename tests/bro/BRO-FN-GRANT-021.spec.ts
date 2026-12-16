import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 제목으로지급정리, 지급정리 } from './helpers/ops-api.helper.js';
import { 고유제목, 보낸지급모으기 } from './helpers/data.helper.js';
import { 지급화면 } from './pages/grants.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-GRANT-021',
  name: '지급 · 회수 화면 지급 이력 2쪽에서 제목 "[QA] 새 지급"으로 지급 보내기 시 지급 이력 1쪽 맨 위 줄 제목이 "[QA] 새 지급"으로 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['지급 이력 2쪽 보는 중'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 지급화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  const 제목 = 고유제목('[QA] 새 지급 BRO-FN-GRANT-021');
  const 보냄 = 보낸지급모으기(page);
  await test.cleanup('[QA] 지급 회수', async () => {
    await 제목으로지급정리(page, 제목);
    await 지급정리(page, 보냄.번호들);
  });
  await test.step('지급 · 회수 화면 진입', async () => {
    await 화면.열기();
    await verify('[지급 · 회수] 화면 제목이 노출된다', await 화면.제목.isVisible(), true, { blocker: true });
  });
  await test.step('지급 이력 [다음] 선택', async () => {
    await 화면.다음쪽(2);
    await verify('지급 이력 2쪽이 표시된다', /^2 \/ \d+$/.test((await 화면.쪽.쪽표시.innerText()).trim()), true, { blocker: true });
  });
  await test.step('제목 "[QA] 새 지급"으로 지급 보내기', async () => {
    await 화면.폼채우기({ 캐릭터: 'qa_player2', 아이템: [{ 이름: '체력 물약', 수량: 1 }], 제목, 사유: '[QA] 새 지급 1쪽' });
    await 화면.폼보내기();
    const 번호 = Number(/^지급 #(\d+) /.exec(await 화면.토스트글())?.[1] ?? '0');
    await 화면.쪽.쪽이될때까지(1);
    await 화면.이력줄(제목).first().waitFor({ timeout: 10_000 }).then(() => undefined, () => undefined);
    await verify('지급 이력 1쪽 맨 위 줄 제목이 "[QA] 새 지급"으로 표시된다', await 화면.맨위줄제목(번호), 제목);
  });
});
