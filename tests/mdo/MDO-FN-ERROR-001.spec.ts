import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 대시보드화면 } from './pages/dashboard.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ERROR-001',
  name: '"/admin/dashboard" 주소 진입 시 403 화면 "이 페이지를 표시할 권한이 없습니다." 가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['역할 없는 사용자 계정 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    userId: z.string().describe('역할 없는 사용자 아이디').optional().meta({ secret: true, account: '사용자' }),
    userPassword: z.string().describe('역할 없는 사용자 비밀번호').optional().meta({ secret: true, account: '사용자' }),
  }),
  expected: z.object({
    권한없음문구: z.string().describe('403 화면 문구').default('이 페이지를 표시할 권한이 없습니다.'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 대시보드화면(page);

  await test.step('"/admin/dashboard" 주소 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 화면.열기();
    await verify('화면 제목이 노출된다', await 화면.틀.제목.isVisible(), true, { blocker: true });
    await verify('403 화면 "이 페이지를 표시할 권한이 없습니다." 가 노출된다', await 화면.오류.문구(expected.권한없음문구).isVisible(), true);
  });
});
