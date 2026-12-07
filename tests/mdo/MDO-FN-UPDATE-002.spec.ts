import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 업데이트화면 } from './pages/software-updates.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-UPDATE-002',
  name: '"/admin/software_updates" 주소 진입 시 개발 도구 보기 권한 없는 Admin 에게 403 화면이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Admin 계정 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    adminId: z.string().describe('Admin 아이디').optional().meta({ secret: true, account: 'Admin' }),
    adminPassword: z.string().describe('Admin 비밀번호').optional().meta({ secret: true, account: 'Admin' }),
  }),
  expected: z.object({
    권한없음문구: z.string().describe('403 화면 문구').default('이 페이지를 표시할 권한이 없습니다'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 업데이트화면(page);

  await test.step('"/admin/software_updates" 주소 진입', async () => {
    await 로그인하기(page, params.adminId, params.adminPassword);
    await 화면.열기();
    await verify('화면 제목이 노출된다', await 화면.틀.제목.isVisible(), true, { blocker: true });
    await verify('개발 도구 보기 권한 없는 Admin 에게 403 화면이 노출된다', await 화면.오류.문구(expected.권한없음문구).isVisible(), true);
  });
});
