import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 기기표시 } from './helpers/data.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 캐릭터번호, 제목으로지급정리, 지급보내기, 지급회수 } from './helpers/ops-api.helper.js';
import { 기록화면 } from './pages/logs.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-LOG-014',
  name: '기록 화면 qa_player2 캐릭터에게 보낸 안 받음 지급을 회수 사유 "QA 회수 기록"으로 회수 후 진입 시 맨 위 지급 · 회수 줄이 작업 "RECALL" · 대상 "지급 #<번호>" · 내용 "회수 1 · 일부 회수 0 · 이미 수령 0 · QA 회수 기록"으로 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['qa_player2 캐릭터에게 보낸 안 받음 지급 1건'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

test(spec, async ({ page, params }) => {
  const 화면 = new 기록화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  const 기기 = await 기기표시(page);
  const 제목 = `[QA] BRO-FN-LOG-014 회수 ${기기}`;
  const 회수사유 = `QA 회수 기록 BRO-FN-LOG-014 ${기기}`;
  let 번호 = 0;
  await test.cleanup('[QA] 지급 회수', async () => {
    await 제목으로지급정리(page, 제목);
  });
  await test.step('qa_player2 캐릭터에게 안 받음 지급 1건 보내기', async () => {
    번호 = await 지급보내기(page, { characterIds: [await 캐릭터번호(page, 'qa_player2')], subject: 제목, items: [{ itemName: '체력 물약', quantity: 1 }], reason: '[QA] 회수 기록 준비' });
  });
  await test.step('기록 화면 진입', async () => {
    await 화면.조건열기({ q: 제목 });
    await verify('보낸 지급 줄이 표시된다', (await 화면.열글('대상')).some((t) => t.startsWith(`지급 #${String(번호)}`)), true, { blocker: true });
  });
  await test.step('회수 사유 "QA 회수 기록"으로 회수 후 기록 화면 진입', async () => {
    await 지급회수(page, 번호, 회수사유);
    await 화면.조건열기({ q: 회수사유 });
    const 맨위 = await 화면.맨위줄();
    const 메뉴 = await verify('맨 위 지급 · 회수 줄 메뉴가 "지급 · 회수"로 표시된다', 맨위['메뉴'] ?? '', '지급 · 회수');
    const 작업 = await verify('맨 위 지급 · 회수 줄 작업이 "RECALL"로 표시된다', 맨위['작업'] ?? '', 'RECALL');
    const 대상 = await verify('맨 위 지급 · 회수 줄 대상이 "지급 #<번호>"로 표시된다', 맨위['대상'] ?? '', `지급 #${String(번호)}`);
    const 내용 = await verify('맨 위 지급 · 회수 줄 내용이 "회수 1 · 일부 회수 0 · 이미 수령 0 · QA 회수 기록"로 표시된다', 맨위['내용'] ?? '', `회수 1 · 일부 회수 0 · 이미 수령 0 · ${회수사유}`);
    await verify('맨 위 지급 · 회수 줄이 작업 "RECALL" · 대상 "지급 #<번호>" · 내용 "회수 1 · 일부 회수 0 · 이미 수령 0 · QA 회수 기록"으로 표시된다', 메뉴 && 작업 && 대상 && 내용, true);
  });
});
