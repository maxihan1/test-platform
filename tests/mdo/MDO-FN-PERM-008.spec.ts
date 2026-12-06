import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정지우기, 계정조치하기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { type 만든계정, 로컬계정만들기 } from './helpers/signup.helper.js';
import { 계정상세화면 } from './pages/account-detail-nav-perm.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-PERM-008',
  name: '그 계정 상세 주소 진입 시 사용자 관리 권한 없는 계정에게 403 화면이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['사용자 관리 없이 대시보드 보기만 가진 역할 계정 로그인 상태 · 제한된 신규 로컬 계정'],
  techniques: ['동등 분할'],
  params: z.object({
    dashOnlyId: z.string().describe('대시보드 보기만 가진 역할 아이디').optional().meta({ secret: true, account: '사용자 관리 없이 대시보드 보기만 가진 역할' }),
    dashOnlyPassword: z.string().describe('대시보드 보기만 가진 역할 비밀번호').optional().meta({ secret: true, account: '사용자 관리 없이 대시보드 보기만 가진 역할' }),
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    권한없음문구: z.string().describe('403 화면 문구').default('이 페이지를 표시할 권한이 없습니다.'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 상세 = new 계정상세화면(page);
  let 계정: 만든계정 | undefined;

  try {
    await test.step('신규 로컬 계정 준비', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 로컬계정만들기(page);
      await 계정조치하기(page, 계정.번호, 'silence');
    });

    await test.step('그 계정 상세 주소 진입', async () => {
      const 번호 = 계정?.번호 ?? '';
      await 로그인하기(page, params.dashOnlyId, params.dashOnlyPassword);
      await 상세.열기(번호);
      await verify('사용자 관리 권한 없는 계정에게 403 화면이 노출된다', await 상세.오류.문구(expected.권한없음문구).isVisible(), true);
    });
  } finally {
    if (계정 !== undefined) {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 계정지우기(page, 계정.번호);
    }
  }
});
