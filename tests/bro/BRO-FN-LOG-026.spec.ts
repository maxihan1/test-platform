import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 기기표시 } from './helpers/data.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 캐릭터번호, 제목으로지급정리, 지급보내기, 지급회수 } from './helpers/ops-api.helper.js';
import { 기록화면 } from './pages/logs.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-LOG-026',
  name: '아이템 흐름 체력 물약 2개 안 받은 지급 회수 후 진입 시 그 지급 번호 줄이 흐름 "회수" · 체력 물약 수량 2 · 누가 운영자 아이디로 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['체력 물약 2개 안 받은 지급 1건'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

test(spec, async ({ page, params }) => {
  const 화면 = new 기록화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  const 제목 = `[QA] BRO-FN-LOG-026 흐름 ${await 기기표시(page)}`;
  let 번호 = 0;
  await test.cleanup('[QA] 지급 회수', async () => {
    await 제목으로지급정리(page, 제목);
  });
  await test.step('qa_player2 캐릭터에게 체력 물약 2개 지급', async () => {
    번호 = await 지급보내기(page, { characterIds: [await 캐릭터번호(page, 'qa_player2')], subject: 제목, items: [{ itemName: '체력 물약', quantity: 2 }], reason: '[QA] 회수 흐름 준비' });
  });
  await test.step('기록 화면 [아이템 흐름] 탭 진입', async () => {
    await 화면.조건열기({ tab: 'items' });
    await verify('그 지급 번호 지급 줄이 표시된다', (await 화면.표읽기()).some((r) => r['지급 번호'] === String(번호) && r['흐름'] === '지급'), true, { blocker: true });
  });
  await test.step('그 지급 회수 후 아이템 흐름 진입', async () => {
    await 지급회수(page, 번호, '[QA] 회수 흐름 확인');
    await 화면.조건열기({ tab: 'items' });
    const 회수줄 = (await 화면.표읽기()).find((r) => r['지급 번호'] === String(번호) && r['흐름'] === '회수') ?? {};
    const 흐름 = await verify('그 지급 번호 줄 흐름이 "회수"로 표시된다', 회수줄['흐름'] ?? '', '회수');
    const 아이템 = await verify('그 지급 번호 회수 줄 아이템이 체력 물약으로 표시된다', 회수줄['아이템 · 재화'] ?? '', '체력 물약');
    const 수량 = await verify('그 지급 번호 회수 줄 수량이 2로 표시된다', 회수줄['수량'] ?? '', '2');
    const 누가 = await verify('그 지급 번호 회수 줄 누가가 운영자 아이디로 표시된다', 회수줄['누가'] ?? '', params.loginId ?? '');
    await verify('그 지급 번호 줄이 흐름 "회수" · 체력 물약 수량 2 · 누가 운영자 아이디로 표시된다', 흐름 && 아이템 && 수량 && 누가, true);
  });
});
