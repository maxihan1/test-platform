import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 초대화면 } from './pages/invites.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-INVITE-001',
  name: '[필터] [모두] · [사용가능] · [만료됨] 이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 초대화면(page);

  await test.step('초대 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[초대] 제목이 노출된다', ((await 화면.틀.제목.textContent()) ?? '').trim(), '초대', { blocker: true });
    const 확인1 = await verify('[모두] 필터가 노출된다', await 화면.필터모두.isVisible(), true);
    const 확인2 = await verify('[사용가능] 필터가 노출된다', await 화면.필터사용가능.isVisible(), true);
    const 확인3 = await verify('[만료됨] 필터가 노출된다', await 화면.필터만료됨.isVisible(), true);
    await verify('[필터] [모두] · [사용가능] · [만료됨] 이 노출된다', 확인1 && 확인2 && 확인3, true);
  });
});
