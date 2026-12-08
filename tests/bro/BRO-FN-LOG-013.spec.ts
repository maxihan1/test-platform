import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 기기표시 } from './helpers/data.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 캐릭터번호, 제목으로지급정리, 지급보내기 } from './helpers/ops-api.helper.js';
import { 기록화면 } from './pages/logs.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-LOG-013',
  name: '기록 화면 qa_player2 캐릭터에게 제목 "[QA] 기록" · 체력 물약 1개 · 골드 10 · 사유 "QA 사유"로 지급 후 진입 시 맨 위 지급 · 회수 줄이 작업 "SEND" · 대상 "지급 #<번호> · 캐릭터 1명" · 내용 "[QA] 기록 · 체력 물약 x1 · 재화 10 · QA 사유"로 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

test(spec, async ({ page, params }) => {
  const 화면 = new 기록화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  const 제목 = `[QA] BRO-FN-LOG-013 기록 ${await 기기표시(page)}`;
  const 사유 = 'QA 사유';
  await test.cleanup('[QA] 지급 회수', async () => {
    await 제목으로지급정리(page, 제목);
  });
  await test.step('기록 화면 진입', async () => {
    await 화면.열기();
    await verify('기록 화면 [총 N건]이 노출된다', await 화면.총건수.isVisible(), true, { blocker: true });
  });
  await test.step('제목 "[QA] 기록" · 체력 물약 1개 · 골드 10 · 사유 "QA 사유"로 qa_player2 캐릭터에게 지급 후 기록 화면 진입', async () => {
    const 번호 = await 지급보내기(page, { characterIds: [await 캐릭터번호(page, 'qa_player2')], subject: 제목, items: [{ itemName: '체력 물약', quantity: 1 }], currencyAmount: 10, reason: 사유 });
    await 화면.조건열기({ q: 제목 });
    const 맨위 = await 화면.맨위줄();
    const 메뉴 = await verify('맨 위 지급 · 회수 줄 메뉴가 "지급 · 회수"로 표시된다', 맨위['메뉴'] ?? '', '지급 · 회수');
    const 작업 = await verify('맨 위 지급 · 회수 줄 작업이 "SEND"로 표시된다', 맨위['작업'] ?? '', 'SEND');
    const 대상 = await verify('맨 위 지급 · 회수 줄 대상이 "지급 #<번호> · 캐릭터 1명"로 표시된다', 맨위['대상'] ?? '', `지급 #${String(번호)} · 캐릭터 1명`);
    const 내용 = await verify('맨 위 지급 · 회수 줄 내용이 "[QA] 기록 · 체력 물약 x1 · 재화 10 · QA 사유"로 표시된다', 맨위['내용'] ?? '', `${제목} · 체력 물약 x1 · 재화 10 · ${사유}`);
    await verify('맨 위 지급 · 회수 줄이 작업 "SEND" · 대상 "지급 #<번호> · 캐릭터 1명" · 내용 "[QA] 기록 · 체력 물약 x1 · 재화 10 · QA 사유"로 표시된다', 메뉴 && 작업 && 대상 && 내용, true);
  });
});
