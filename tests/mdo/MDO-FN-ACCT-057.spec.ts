import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호찾기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 계정게시물화면 } from './pages/account-statuses.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACCT-057',
  name: 'qa_user2 계정 게시물 주소 진입 시 신고 관리 · 사용자 관리 권한 없는 계정에게 403 화면이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['대시보드 보기 없이 분류 관리만 가진 역할 계정 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    triageId: z.string().describe('분류 관리만 가진 역할 계정 아이디').optional().meta({ secret: true, account: '대시보드 보기 없이 분류 관리만 가진 역할' }),
    triagePassword: z.string().describe('분류 관리만 가진 역할 계정 비밀번호').optional().meta({ secret: true, account: '대시보드 보기 없이 분류 관리만 가진 역할' }),
    대상아이디: z.string().min(1).describe('qa_user2 계정 아이디 — 역할 없고 이메일이 확인된 로컬 계정').default('qa_user2'),
  }),
  expected: z.object({
    응답코드: z.number().describe('권한 없는 계정이 받는 응답 코드').default(403),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 계정게시물화면(page);
  let 번호 = '';

  await test.step('qa_user2 계정 번호 확인', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    번호 = await 계정번호찾기(page, params.대상아이디);
    await verify('qa_user2 계정 번호가 확인된다', 번호 !== '', true, { blocker: true });
  });

  await test.step('qa_user2 계정 게시물 주소 진입', async () => {
    await 로그인하기(page, params.triageId, params.triagePassword);
    await verify('신고 관리 · 사용자 관리 권한 없는 계정에게 403 화면이 노출된다', await 화면.주소열기(번호), expected.응답코드);
  });
});
