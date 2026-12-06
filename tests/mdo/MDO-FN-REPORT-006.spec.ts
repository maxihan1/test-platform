import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 신고만들기, 신고해결 } from './helpers/admin-api.helper.js';
import { 신고상세화면 } from './pages/report-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-REPORT-006',
  name: '케이스가 만든 신고 상세 주소 진입 시 신고 관리 권한 없는 사용자에게 403 화면이 노출된다',
  platforms: ['desktop', 'mobile'],
  techniques: ['동등 분할'],
  precondition: ['역할 없는 사용자 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    userId: z.string().describe('사용자 아이디').optional().meta({ secret: true, account: '사용자' }),
    userPassword: z.string().describe('사용자 비밀번호').optional().meta({ secret: true, account: '사용자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 상세 = new 신고상세화면(page);
  let 번호: string | undefined;

  try {
    await test.step('케이스가 만든 신고 상세 주소 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      번호 = await 신고만들기(page, 'qa_user2');
      await 로그인하기(page, params.userId, params.userPassword);
      const 코드 = await 상세.열기상태(번호);
      const 막힘 = await verify('응답 코드 403 이 반환된다', 코드, 403);
      const 문구 = await verify('"이 페이지를 표시할 권한이 없습니다." 문구가 노출된다', await 상세.오류.문구('이 페이지를 표시할 권한이 없습니다.').isVisible(), true);
      await verify('신고 관리 권한 없는 사용자에게 403 화면이 노출된다', 막힘 && 문구, true);
    });
  } finally {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    if (번호 !== undefined) await 신고해결(page, 번호);
  }
});
