import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 이메일도메인차단번호찾기, 이메일도메인차단지우기 } from './helpers/admin-api.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 새이메일도메인차단화면 } from './pages/email-domain-block-new.page.js';
import { 차단된이메일도메인화면 } from './pages/email-domain-blocks.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-BLOCK-028',
  name: '[도메인 추가하기] 선택 후 뒤로 가기 시 입력한 도메인의 이메일 도메인 차단이 두 번 처리되지 않고 1건만 남는다',
  platforms: ['desktop', 'mobile'],
  techniques: ['오류 추정'],
  precondition: ['Owner 계정 로그인 상태 · 새 이메일 도메인 차단 화면 · 신규 도메인으로 [도메인 검사] 완료'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 추가 = new 새이메일도메인차단화면(page);
  const 목록 = new 차단된이메일도메인화면(page);
  const 도메인 = `${고유이름('rfe')}.example`;
  let 차단번호: string | null = null;

  try {
    await test.step('새 이메일 도메인 차단 화면 진입 후 신규 도메인으로 [도메인 검사]', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 추가.열기();
      await 추가.검사하기(도메인);
      await verify('[도메인 추가하기] 버튼이 노출된다', await 추가.도메인추가하기.isVisible(), true, { blocker: true });
    });

    await test.step('[도메인 추가하기] 선택 후 뒤로 가기', async () => {
      await 추가.추가후뒤로가기();
      await 목록.열기();
      await 목록.검색(도메인);
      await verify('입력한 도메인의 이메일 도메인 차단이 두 번 처리되지 않고 1건만 남는다', await 목록.도메인링크(도메인).count(), 1);
    });
  } finally {
    차단번호 = await 이메일도메인차단번호찾기(page, 도메인);
    if (차단번호 !== null) await 이메일도메인차단지우기(page, 차단번호);
  }
});
