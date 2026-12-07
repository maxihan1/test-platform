import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 이용약관초안화면 } from './pages/terms-of-service-draft.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-TOS-004',
  name: '[시행일] 칸에 "10일~30일" 이 합리적이라는 안내가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 이용약관초안화면(page);

  await test.step('이용 약관 초안 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[이용 약관] 화면 제목이 노출된다', (await 화면.틀.제목.textContent())?.trim() ?? '', '이용 약관', { blocker: true });
    await verify('[시행일] 칸에 "10일~30일" 이 합리적이라는 안내가 노출된다', await 화면.시행일안내.isVisible(), true);
  });
});
