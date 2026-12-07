import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 신고목록화면 } from './pages/reports.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-REPORT-002',
  name: '"/admin/reports" 주소 진입 시 신고 관리 권한 없는 계정에게 403 화면이 노출된다',
  platforms: ['desktop', 'mobile'],
  techniques: ['동등 분할'],
  precondition: ['사용자 관리 없이 대시보드 보기만 가진 역할 계정 로그인 상태'],
  params: z.object({
    viewerId: z.string().describe('대시보드 보기 역할 아이디').optional().meta({ secret: true, account: '사용자 관리 없이 대시보드 보기만 가진 역할' }),
    viewerPassword: z.string().describe('대시보드 보기 역할 비밀번호').optional().meta({ secret: true, account: '사용자 관리 없이 대시보드 보기만 가진 역할' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 신고목록화면(page);

  await test.step('"/admin/reports" 주소 진입', async () => {
    await 로그인하기(page, params.viewerId, params.viewerPassword);
    const 코드 = await 화면.열기();
    const 막힘 = await verify('응답 코드 403 이 반환된다', 코드, 403);
    const 문구 = await verify('"이 페이지를 표시할 권한이 없습니다." 문구가 노출된다', await 화면.오류.문구('이 페이지를 표시할 권한이 없습니다.').isVisible(), true);
    await verify('신고 관리 권한 없는 계정에게 403 화면이 노출된다', 막힘 && 문구, true);
  });
});
