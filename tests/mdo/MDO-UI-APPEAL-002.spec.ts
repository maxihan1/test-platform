import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 이의제기화면 } from './pages/appeals.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-APPEAL-002',
  name: 'troll_kim 이의 행에 처벌 종류 · 날짜 · "이의제기 대기중" 상태가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 이의제기화면(page);

  await test.step('이의제기 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[이의제기] 목록 제목이 노출된다', ((await 화면.틀.제목.textContent()) ?? '').trim(), '이의제기', { blocker: true });
    const 확인1 = await verify('troll_kim 이의 행에 처벌 종류가 노출된다', (await 화면.이의줄처벌종류('troll_kim')) !== '', true);
    const 확인2 = await verify('troll_kim 이의 행에 날짜가 노출된다', await 화면.이의줄시각('troll_kim').isVisible(), true);
    const 확인3 = await verify('troll_kim 이의 행에 "이의제기 대기중" 상태가 노출된다', await 화면.이의줄글('troll_kim', '이의제기 대기중').isVisible(), true);
    await verify('troll_kim 이의 행에 처벌 종류 · 날짜 · "이의제기 대기중" 상태가 노출된다', 확인1 && 확인2 && 확인3, true);
  });
});
