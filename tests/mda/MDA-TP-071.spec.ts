import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 사용자명 } from './helpers/app.helper.js';
import { 사람프로필로 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글올리기, 내글비우기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 프로필화면 } from './pages/profile.page.js';

const FN_ROLE_002 = defineCase({
  tcId: 'MDA-FN-ROLE-002',
  name: '[프로필] 화면 제한된 두 번째 사용자 프로필 진입 시 두 번째 사용자 프로필이 가림 없이 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 운영자가 두 번째 사용자 계정을 제한한 상태'],
  held: '보류 — 테스트 계정 없음 — 관리자 계정은 웹 로그인이 2단계 인증 화면에 머물러 토큰을 못 받는다',
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-071',
  name: '운영자가 제한한 두 번째 사용자 프로필과 글을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_ROLE_002],
});

test(procedure, async ({ driver, params }) => {
  계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 프로필 = new 프로필화면(driver);
  const 둘째글 = 'QA MDA-TP-071 제한 계정 글';

  await test.cleanup('두 번째 사용자가 올린 QA MDA-TP-071 글 삭제', async () => {
    await 내글비우기(둘째, 'QA MDA-TP-071');
  });

  await test.step('홈 화면 진입', async () => {
    await 글올리기(둘째, 둘째글);
    await 홈에들어가기(driver);
  });

  await test.case(FN_ROLE_002, async () => {
    await test.step('제한된 두 번째 사용자 프로필 진입', async () => {
      await 사람프로필로(driver, 사용자명(둘째.아이디));
      await verify('[프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await verify('두 번째 사용자 프로필이 가림 없이 표시된다', (await 프로필.계정이름읽기()).includes(`@${사용자명(둘째.아이디)}`), true);
      await 프로필.당겨새로고침();
      await verify('두 번째 사용자 글이 가림 없이 표시된다', (await 프로필.글줄찾기(둘째글).then(() => true, () => false)), true);
    });
  });
});
