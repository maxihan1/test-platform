import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 기기표시 } from './helpers/data.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 캐릭터번호, 제목으로지급정리, 지급보내기 } from './helpers/ops-api.helper.js';
import { 기록화면 } from './pages/logs.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-LOG-025',
  name: '아이템 흐름 qa_player2 캐릭터에게 골드 300 지급 후 진입 시 그 지급 번호 재화 줄이 [수량] 빈 칸 · [재화] "300"으로 표시된다',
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
  const 제목 = `[QA] BRO-FN-LOG-025 흐름 ${await 기기표시(page)}`;
  let 번호 = 0;
  await test.cleanup('[QA] 지급 회수', async () => {
    await 제목으로지급정리(page, 제목);
  });
  await test.step('기록 화면 [아이템 흐름] 탭 진입', async () => {
    await 화면.조건열기({ tab: 'items' });
    await verify('아이템 흐름 표가 노출된다', await 화면.열이름('흐름').isVisible(), true, { blocker: true });
  });
  await test.step('골드 300 으로 qa_player2 캐릭터에게 지급 후 아이템 흐름 진입', async () => {
    번호 = await 지급보내기(page, { characterIds: [await 캐릭터번호(page, 'qa_player2')], subject: 제목, currencyAmount: 300, reason: '[QA] 재화 흐름 확인' });
    await 화면.조건열기({ tab: 'items' });
    const 재화줄 = (await 화면.표읽기()).find((r) => r['지급 번호'] === String(번호)) ?? {};
    const 수량 = await verify('그 지급 번호 재화 줄 [수량]이 빈 칸으로 표시된다', 재화줄['수량'], '');
    const 재화 = await verify('그 지급 번호 재화 줄 [재화]가 "300"으로 표시된다', 재화줄['재화'], '300');
    await verify('그 지급 번호 재화 줄이 [수량] 빈 칸 · [재화] "300"으로 표시된다', 수량 && 재화, true);
  });
});
