import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 이의제기화면 } from './pages/appeals.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-APPEAL-003',
  name: '이의제기 화면에서 [거부됨] 선택 시 "이의제기 없음." 문구가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 거부된 이의제기 0건'],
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
  });

  await test.step('이의제기 화면에서 [거부됨] 선택', async () => {
    await 화면.거부됨선택();
    await verify('"이의제기 없음." 문구가 노출된다', await 화면.없음문구.isVisible(), true);
  });
});
