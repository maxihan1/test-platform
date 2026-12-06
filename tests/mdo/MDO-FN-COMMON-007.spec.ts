import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 대시보드화면 } from './pages/dashboard.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-COMMON-007',
  name: '대시보드 화면 진입 시 사이드바 [관리] 묶음에 [FASP] 메뉴가 노출되지 않는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 대시보드화면(page);

  await test.step('대시보드 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await 화면.틀.사이드바.펼치기();
    await verify('사이드바 [관리] 묶음의 [대시보드] 메뉴가 노출된다', await 화면.틀.사이드바.묶음메뉴('관리', '대시보드').isVisible(), true, { blocker: true });
    await verify('사이드바 [관리] 묶음에 [FASP] 메뉴가 노출되지 않는다', await 화면.틀.사이드바.묶음메뉴('관리', 'FASP').isVisible(), false);
  });
});
