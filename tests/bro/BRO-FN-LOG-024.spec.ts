import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 기기표시 } from './helpers/data.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 캐릭터번호, 제목으로지급정리, 지급보내기 } from './helpers/ops-api.helper.js';
import { 기록화면 } from './pages/logs.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-LOG-024',
  name: '아이템 흐름 qa_player2 캐릭터에게 체력 물약 2개 · 강철 롱소드 1개 지급 후 진입 시 그 지급 번호 줄이 흐름 "지급" 2줄(체력 물약 수량 2 · 강철 롱소드 수량 1) · 누가 운영자 아이디로 표시된다',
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
  const 제목 = `[QA] BRO-FN-LOG-024 흐름 ${await 기기표시(page)}`;
  let 번호 = 0;
  await test.cleanup('[QA] 지급 회수', async () => {
    await 제목으로지급정리(page, 제목);
  });
  await test.step('기록 화면 [아이템 흐름] 탭 진입', async () => {
    await 화면.조건열기({ tab: 'items' });
    await verify('아이템 흐름 표가 노출된다', await 화면.열이름('흐름').isVisible(), true, { blocker: true });
  });
  await test.step('체력 물약 2개 · 강철 롱소드 1개로 qa_player2 캐릭터에게 지급 후 아이템 흐름 진입', async () => {
    번호 = await 지급보내기(page, { characterIds: [await 캐릭터번호(page, 'qa_player2')], subject: 제목, items: [{ itemName: '체력 물약', quantity: 2 }, { itemName: '강철 롱소드', quantity: 1 }], reason: '[QA] 아이템 흐름 확인' });
    await 화면.조건열기({ tab: 'items' });
    const 줄들 = (await 화면.표읽기()).filter((r) => r['지급 번호'] === String(번호));
    const 줄수 = await verify('그 지급 번호 줄이 2줄 표시된다', 줄들.length, 2);
    const 흐름 = await verify('그 지급 번호 줄 흐름이 "지급"으로 표시된다', [...new Set(줄들.map((r) => r['흐름']))].join(', '), '지급');
    const 물약 = await verify('체력 물약 줄 수량이 2로 표시된다', 줄들.find((r) => r['아이템 · 재화'] === '체력 물약')?.['수량'] ?? '', '2');
    const 롱소드 = await verify('강철 롱소드 줄 수량이 1로 표시된다', 줄들.find((r) => r['아이템 · 재화'] === '강철 롱소드')?.['수량'] ?? '', '1');
    const 누가 = await verify('그 지급 번호 줄 누가가 운영자 아이디로 표시된다', [...new Set(줄들.map((r) => r['누가']))].join(', '), params.loginId ?? '');
    await verify('그 지급 번호 줄이 흐름 "지급" 2줄(체력 물약 수량 2 · 강철 롱소드 수량 1) · 누가 운영자 아이디로 표시된다', 줄수 && 흐름 && 물약 && 롱소드 && 누가, true);
  });
});
