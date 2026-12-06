import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 이메일도메인차단만들기, 이메일도메인차단번호찾기, 이메일도메인차단지우기 } from './helpers/admin-api.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 차단된이메일도메인화면 } from './pages/email-domain-blocks.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-BLOCK-003',
  name: '차단된 이메일 도메인 화면 진입 시 그 도메인 행에 "지난 주 동안" 으로 시작하는 가입 시도 문구가 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 이메일 도메인 차단'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 목록 = new 차단된이메일도메인화면(page);
  const 도메인 = `${고유이름('rfe')}.example`;
  let 차단번호: string | null = null;

  try {
    await test.step('차단된 이메일 도메인 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      차단번호 = await 이메일도메인차단만들기(page, 도메인);
      await 목록.열기();
      await verify('그 도메인 행이 노출된다', await 목록.도메인링크(도메인).isVisible(), true, { blocker: true });
      await verify('그 도메인 행에 "지난 주 동안" 으로 시작하는 가입 시도 문구가 표시된다', await 목록.가입시도문구(도메인).isVisible(), true);
    });
  } finally {
    차단번호 = await 이메일도메인차단번호찾기(page, 도메인);
    if (차단번호 !== null) await 이메일도메인차단지우기(page, 차단번호);
  }
});
