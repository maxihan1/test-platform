import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-PROFILE-011',
  name: '"개인 메모 (나에게만 보입니다)"와 [편집]이 노출되고 [⋯] 메뉴 항목이 [개인 메모 편집]으로 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 프로필동작화면(page);

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 화면.관계까지열기('minjun_dev');
    await verify('minjun_dev 프로필 화면이 노출된다', await 화면.이름.isVisible(), true, { blocker: true });
  });

  await test.step('minjun_dev 프로필 화면 진입', async () => {
    const 제목 = await verify('"개인 메모 (나에게만 보입니다)" 구획이 노출된다', await 나타났나(화면.메모제목), true);
    const 편집 = await verify('[편집] 버튼이 노출된다', await 화면.메모편집.isVisible(), true);
    await 화면.메뉴열기();
    const 항목 = await verify('[⋯] 메뉴 항목이 [개인 메모 편집]으로 노출된다', await 화면.메뉴항목(/개인 메모 편집/).isVisible(), true);
    await verify('"개인 메모 (나에게만 보입니다)"와 [편집]이 노출되고 [⋯] 메뉴 항목이 [개인 메모 편집]으로 노출된다', 제목 && 편집 && 항목, true);
  });
});
