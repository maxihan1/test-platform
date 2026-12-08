import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 기기표시 } from './helpers/data.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 캐릭터번호, 제목으로지급정리, 지급보내기 } from './helpers/ops-api.helper.js';
import { 대시보드화면 } from './pages/dashboard.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-DASH-009',
  name: '대시보드 qa_player2 캐릭터에게 지급 1건 보낸 후 진입 시 [아직 안 받은 지급 우편] 카드 숫자가 1 늘어 표시된다',
  platforms: ['desktop'],
  precondition: ['운영자 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({
    늘어난수: z.number().describe('지급 뒤 늘어난 카드 숫자').default(1),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 대시보드화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  const 제목 = `[QA] BRO-FN-DASH-009 안 받은 우편 ${await 기기표시(page)}`;
  await test.cleanup('[QA] 지급 회수', async () => {
    await 제목으로지급정리(page, 제목);
  });
  let 전 = 0;
  await test.step('대시보드 진입', async () => {
    await 화면.열기();
    await verify('[아직 안 받은 지급 우편] 카드가 노출된다', await 화면.카드('아직 안 받은 지급 우편').isVisible(), true, { blocker: true });
    전 = await 화면.숫자읽기('아직 안 받은 지급 우편');
  });
  await test.step('qa_player2 캐릭터에게 지급 1건 보낸 후 대시보드 진입', async () => {
    await 지급보내기(page, { characterIds: [await 캐릭터번호(page, 'qa_player2')], subject: 제목, items: [{ itemName: '체력 물약', quantity: 1 }], reason: '[QA] BRO-FN-DASH-009 안 받은 우편 숫자' });
    await 화면.열기();
    await verify('[아직 안 받은 지급 우편] 카드 숫자가 1 늘어 표시된다', (await 화면.숫자읽기('아직 안 받은 지급 우편')) - 전, expected.늘어난수);
  });
});
