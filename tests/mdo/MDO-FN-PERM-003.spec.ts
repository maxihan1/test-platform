import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호찾기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 계정조치화면 } from './pages/account-action-nav-perm.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-PERM-003',
  name: 'qa_user2 동결 조치 주소 진입 시 사용자 관리 권한 없는 계정에게 403 화면이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['사용자 관리 없이 대시보드 보기만 가진 역할 계정 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    dashOnlyId: z.string().describe('대시보드 보기만 가진 역할 아이디').optional().meta({ secret: true, account: '사용자 관리 없이 대시보드 보기만 가진 역할' }),
    dashOnlyPassword: z.string().describe('대시보드 보기만 가진 역할 비밀번호').optional().meta({ secret: true, account: '사용자 관리 없이 대시보드 보기만 가진 역할' }),
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    대상: z.string().min(1).describe('대상 계정 아이디 — 역할 없는 로컬 계정').default('qa_user2'),
  }),
  expected: z.object({
    권한없음문구: z.string().describe('403 화면 문구').default('이 페이지를 표시할 권한이 없습니다.'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 계정조치화면(page);
  let 번호 = '';

  await test.step('대상 계정 번호 조회', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    번호 = await 계정번호찾기(page, params.대상);
    await verify('대상 계정 번호가 조회된다', /^\d+$/.test(번호), true, { blocker: true });
  });

  await test.step('qa_user2 동결 조치 주소 진입', async () => {
    await 로그인하기(page, params.dashOnlyId, params.dashOnlyPassword);
    await 화면.열기(번호, 'disable');
    await verify('사용자 관리 권한 없는 계정에게 403 화면이 노출된다', await 화면.오류.문구(expected.권한없음문구).isVisible(), true);
  });
});
