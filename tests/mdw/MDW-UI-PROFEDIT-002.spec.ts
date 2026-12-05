import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 공개프로필설정화면 } from './pages/profile-settings.page.js';
import { 프로필편집화면 } from './pages/profile-edit.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-PROFEDIT-002',
  name: '프로필 편집 화면으로 이동한다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 설정 = new 공개프로필설정화면(page);
  const 편집 = new 프로필편집화면(page);

  await test.step('일반 회원 로그인 후 설정 [공개 프로필] 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 설정.열기();
    await verify('[공개 프로필] 배너 [이동] 링크가 노출된다', await 설정.이동.isVisible(), true, { blocker: true });
  });

  await test.step('설정 [공개 프로필] 배너 [이동] 선택', async () => {
    await 설정.이동누르기();
    await verify('프로필 편집 화면으로 이동한다', 편집.주소경로(), '/profile/edit');
  });
});
