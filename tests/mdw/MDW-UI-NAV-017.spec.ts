import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정설정화면 } from './pages/account-edit.page.js';
import { 외관설정화면 } from './pages/discover-settings.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-NAV-017',
  name: '[환경설정] 하위 메뉴만 펼쳐지고 다른 구획 하위 메뉴는 노출되지 않는다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 계정 = new 계정설정화면(page);
  const 외관 = new 외관설정화면(page);

  await test.step('일반 회원 로그인 후 [계정 설정] 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 계정.열기();
    await verify('[계정] 하위 메뉴 [계정 설정] 항목이 노출된다', await 계정.안내.항목('계정 설정').isVisible(), true, { blocker: true });
  });

  await test.step('설정 왼쪽 메뉴 [환경설정] 선택', async () => {
    await 계정.안내.항목('환경설정').click();
    await 외관.오늘의유행.waitFor();
    const 펼침 = await verify('[환경설정] 하위 메뉴 [외관] 항목이 노출된다', await 외관.설정.항목('외관').isVisible(), true);
    const 접힘 = await verify('[계정] 하위 메뉴 [계정 설정] 항목이 노출되지 않는다', await 외관.설정.항목('계정 설정').isVisible(), false);
    await verify('[환경설정] 하위 메뉴만 펼쳐지고 다른 구획 하위 메뉴는 노출되지 않는다', 펼침 && 접힘, true);
  });
});
