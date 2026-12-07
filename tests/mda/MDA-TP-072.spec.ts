import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 사용자명 } from './helpers/app.helper.js';
import { 사람프로필로 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 팔로우하기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 프로필화면 } from './pages/profile.page.js';

const FN_STATE_001 = defineCase({
  tcId: 'MDA-FN-STATE-001',
  name: '[프로필] 화면 일반 회원 프로필의 [팔로우] 버튼 선택 시 [팔로우] 버튼이 요청됨 상태로 변경된다',
  platforms: ['android'],
  precondition: ['두 번째 사용자 로그인 상태; 잠긴 계정인 일반 회원; 두 번째 사용자가 일반 회원을 팔로우하지 않는 상태'],
  held: '보류 — 디바이스 실행 내내 Fail([팔로우] 버튼이 요청됨 상태로 변경된다) (해 본 것: 20261206100413091-알림-팔로우요청-QR.json · 팔로우 요청 알림 보고 아바타 누르기 1번 · req_yoon 팔로우 버튼 누르기 1번(두 번째 사용자 대신) · QR 코드 스캔 누르기 1번)',
  params: z.object({
    loginId: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    loginPassword: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
    memberId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    memberPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-072',
  name: '두 번째 사용자가 잠긴 계정인 일반 회원을 팔로우해 요청됨이 되는지 본다',
  platforms: ['android'],
  precondition: ['두 번째 사용자 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  cases: [FN_STATE_001],
});

test(procedure, async ({ driver, params }) => {
  const 둘째 = 계정꺼내기(params.loginId, params.loginPassword);
  const 회원 = 계정꺼내기(params.memberId, params.memberPassword);
  const 프로필 = new 프로필화면(driver);
  const 회원이름 = 사용자명(회원.아이디);

  await test.cleanup('두 번째 사용자의 일반 회원 팔로우 요청 취소', async () => {
    await 팔로우하기(둘째, 회원이름, false);
  });

  await test.step('홈 화면 진입', async () => {
    await 팔로우하기(둘째, 회원이름, false);
    await 홈에들어가기(driver);
  });

  await test.case(FN_STATE_001, async () => {
    await test.step('일반 회원 프로필의 [팔로우] 버튼 선택', async () => {
      await 사람프로필로(driver, 회원이름);
      await verify('[프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      const 전 = await 프로필.동작버튼글읽기();
      await 프로필.동작버튼누르기();
      await verify('[팔로우] 버튼이 요청됨 상태로 변경된다', await 프로필.동작버튼글바뀔때까지(전), '요청됨');
    });
  });
});
