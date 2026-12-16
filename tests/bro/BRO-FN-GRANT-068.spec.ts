import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 제목으로지급정리, 지급보내기, 지급정리, 지급회수, 캐릭터번호 } from './helpers/ops-api.helper.js';
import { 고유제목, 보낸지급모으기 } from './helpers/data.helper.js';
import { 지급화면 } from './pages/grants.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-GRANT-068',
  name: '지급 · 회수 화면 API 로 만든 안 받은 지급을 2쪽 표에서 회수 시 쪽 표시가 "2 / N"으로 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['지급 이력 2쪽 보는 중 · 2쪽에 안 받은 지급 없음'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 지급화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  const 제목 = 고유제목('[QA] BRO-FN-GRANT-068 회수');
  const 밀기 = 고유제목('[QA] BRO-FN-GRANT-068 밀기');
  const 보냄 = 보낸지급모으기(page);
  await test.cleanup('[QA] 지급 회수', async () => {
    await 제목으로지급정리(page, 제목);
    await 제목으로지급정리(page, 밀기);
    await 지급정리(page, 보냄.번호들);
  });
  let 번호 = 0;
  await test.step('안 받은 지급 1건과 회수한 지급 20건 API 로 보낸 후 지급 이력 [다음] 선택', async () => {
    const 캐릭터 = await 캐릭터번호(page, 'qa_player2');
    번호 = await 지급보내기(page, { characterIds: [캐릭터], subject: 제목, items: [{ itemName: '체력 물약', quantity: 1 }], reason: '[QA] 2쪽 회수 대상' });
    const 밀기번호들 = await Promise.all(Array.from({ length: 20 }, () => 지급보내기(page, { characterIds: [캐릭터], subject: 밀기, items: [{ itemName: '체력 물약', quantity: 1 }], reason: '[QA] 2쪽으로 밀기' })));
    await Promise.all(밀기번호들.map((n) => 지급회수(page, n, '[QA] 2쪽으로 밀기 정리')));
    await 화면.열기();
    await 화면.다음쪽(2);
    await verify('그 지급 줄이 2쪽에 노출된다', await 화면.회수버튼(화면.이력줄번호(번호)).isVisible(), true, { blocker: true });
  });
  await test.step('API 로 만든 안 받은 지급을 2쪽 표에서 회수', async () => {
    const 줄 = 화면.이력줄번호(번호);
    await 화면.회수창열기(줄);
    await 화면.회수하기('[QA] 2쪽 회수');
    const 버튼사라짐 = await 화면.회수버튼(줄).waitFor({ state: 'detached', timeout: 10_000 }).then(() => true, () => false);
    await verify('2쪽 그 지급 줄에서 [회수] 버튼이 사라진다', 버튼사라짐 && (await 화면.이력줄번호(번호).isVisible()), true);
    await verify('쪽 표시가 "2 / N"으로 표시된다', (await 화면.쪽.쪽표시.innerText()).trim().replace(/ \/ \d+$/, ' / N'), '2 / N');
  });
});
