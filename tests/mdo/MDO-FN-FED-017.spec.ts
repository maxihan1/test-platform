import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 도메인차단만들기, 도메인차단번호찾기, 도메인차단지우기 } from './helpers/admin-api.helper.js';
import { 확인창답하기 } from './helpers/page-setup.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 서버상세화면 } from './pages/instance-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-FED-017',
  name: '서버 상세 [도메인 차단 취소] 선택 시 "도메인 차단이 해제되었습니다" 알림이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 도메인 차단'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 상세 = new 서버상세화면(page);
  const 도메인 = `${고유이름('rf')}.example`;
  let 차단번호: string | null = null;

  try {
    await test.step('도메인 차단 생성 후 서버 상세 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      차단번호 = await 도메인차단만들기(page, 도메인);
      await 상세.열기(도메인);
      await verify('[도메인 차단 취소] 가 노출된다', await 상세.도메인차단취소.isVisible(), true, { blocker: true });
    });

    await test.step('서버 상세 [도메인 차단 취소] 선택', async () => {
      await 확인창답하기(page, true);
      await 상세.차단취소();
      await verify('"도메인 차단이 해제되었습니다" 알림이 노출된다', await 상세.틀.알림.글('도메인 차단이 해제되었습니다').isVisible(), true);
    });
  } finally {
    차단번호 = await 도메인차단번호찾기(page, 도메인);
    if (차단번호 !== null) await 도메인차단지우기(page, 차단번호);
  }
});
