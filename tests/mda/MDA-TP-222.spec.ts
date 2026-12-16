import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정조치풀기, 계정조치하기 } from './helpers/admin.helper.js';
import { 사용자명 } from './helpers/app.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글올리기, 내글비우기 } from './helpers/mastodon-api.helper.js';
import { 남의프로필열기 } from './helpers/profile.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 목록글자있나 } from './helpers/timeline.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 프로필화면 } from './pages/profile.page.js';

const FN_ROLE_004 = defineCase({
  tcId: 'MDA-FN-ROLE-004',
  name: '제한된 두 번째 사용자 프로필 진입 시 두 번째 사용자 프로필이 가림 없이 표시된다',
  platforms: ['android'],
  precondition: ['운영자가 두 번째 사용자 계정을 제한한 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-222',
  name: '제한된 두 번째 사용자 프로필을 연다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_ROLE_004],
});

test(procedure, async ({ driver, params, admin }) => {
  계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 프로필 = new 프로필화면(driver);
  const 둘째글 = 'QA MDA-TP-222 제한 계정 글';

  await test.cleanup('두 번째 사용자가 올린 QA MDA-TP-222 글 삭제, 두 번째 사용자 제한 해제', async () => {
    await 내글비우기(둘째, 'QA MDA-TP-222');
    await 계정조치풀기(admin, 사용자명(둘째.아이디));
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    await verify('일반 회원 로그인 상태', await new 홈화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(FN_ROLE_004, async () => {
    await test.step('두 번째 사용자 공개 글 올리고 관리 API 로 두 번째 사용자 계정 제한', async () => {
      await 글올리기(둘째, 둘째글);
      const 상태 = await 계정조치하기(admin, 사용자명(둘째.아이디), 'silence');
      await verify('운영자가 두 번째 사용자 계정을 제한한 상태', 상태.silenced, true, { blocker: true });
    });
    await test.step('제한된 두 번째 사용자 프로필 진입', async () => {
      await 남의프로필열기(driver, 사용자명(둘째.아이디));
      await verify('두 번째 사용자 [프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await verify('두 번째 사용자 프로필이 가림 없이 표시된다', await 프로필.숫자칸보이나('게시물'), true);
      await verify('두 번째 사용자 글이 가림 없이 표시된다', await 목록글자있나(driver, 둘째글, 'scroller'), true);
    });
  });
});
