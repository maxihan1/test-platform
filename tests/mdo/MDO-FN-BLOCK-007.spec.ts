import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 이메일도메인차단만들기, 이메일도메인차단번호찾기, 이메일도메인차단지우기 } from './helpers/admin-api.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 새이메일도메인차단화면 } from './pages/email-domain-block-new.page.js';
import { 차단된이메일도메인화면 } from './pages/email-domain-blocks.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-BLOCK-007',
  name: '같은 도메인으로 다시 [도메인 추가하기] 선택 시 차단이 하나 더 만들어지지 않고 오류가 노출된다',
  platforms: ['desktop', 'mobile'],
  techniques: ['동등 분할'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 이메일 도메인 차단'],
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
    await test.step('이메일 도메인 차단 생성 후 새 이메일 도메인 차단 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      차단번호 = await 이메일도메인차단만들기(page, 도메인);
      await 추가.열기();
      await verify('[도메인 검사] 버튼이 노출된다', await 추가.도메인검사.isVisible(), true, { blocker: true });
    });

    await test.step('같은 도메인으로 다시 [도메인 추가하기] 선택', async () => {
      await 추가.검사하기(도메인);
      await 추가.추가하기();
      const 오류 = await verify('오류가 노출된다', await 추가.틀.알림.오류.isVisible(), true);
      await 목록.열기();
      await 목록.검색(도메인);
      const 하나 = await verify('차단이 하나 더 만들어지지 않는다', await 목록.도메인링크(도메인).count(), 1);
      await verify('차단이 하나 더 만들어지지 않고 오류가 노출된다', 하나 && 오류, true);
    });
  } finally {
    차단번호 = await 이메일도메인차단번호찾기(page, 도메인);
    if (차단번호 !== null) await 이메일도메인차단지우기(page, 차단번호);
  }
});
