import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 사용자명 } from './helpers/app.helper.js';
import { 남의프로필열기 } from './helpers/profile.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 팔로우하기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 프로필화면 } from './pages/profile.page.js';

const UI_PROFILE_023 = defineCase({
  tcId: 'MDA-UI-PROFILE-023',
  name: '동작 버튼이 [Request to follow]로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자 잠긴 계정 설정 상태; 두 번째 사용자만 일반 회원을 팔로우하는 상태'],
  held: '보류 — 두 번째 사용자 계정을 잠그면 같은 계정을 쓰는 다른 프로시저의 팔로우가 승인 대기로 변경된다 (해 본 것: 20261205105614812-시드프로필팔로잉.json · 시드 프로필 검색 1번)',
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

const FN_PROFILE_009 = defineCase({
  tcId: 'MDA-FN-PROFILE-009',
  name: '[남의 프로필] 화면 두 번째 사용자 프로필 [Request to follow] 버튼 선택 시 동작 버튼이 [Cancel request]로 변경된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자 잠긴 계정 설정 상태; 두 번째 사용자만 일반 회원을 팔로우하는 상태'],
  held: '보류 — 두 번째 사용자 계정을 잠그면 같은 계정을 쓰는 다른 프로시저의 팔로우가 승인 대기로 변경된다 (해 본 것: 20261205105614812-시드프로필팔로잉.json · 시드 프로필 검색 1번)',
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-134',
  name: '나만 팔로우하는 잠긴 계정에 팔로우 요청을 보낸다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_PROFILE_023, FN_PROFILE_009],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 둘째이름 = 사용자명(둘째.아이디);
  const 프로필 = new 프로필화면(driver);

  await test.cleanup('두 번째 사용자 팔로우 요청 취소 · 두 번째 사용자의 일반 회원 팔로우 해제', async () => {
    await 팔로우하기(회원, 둘째이름, false);
    await 팔로우하기(둘째, 사용자명(회원.아이디), false);
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_PROFILE_023, async () => {
    await test.step('두 번째 사용자 프로필 진입', async () => {
      await 팔로우하기(회원, 둘째이름, false);
      await 팔로우하기(둘째, 사용자명(회원.아이디));
      await 남의프로필열기(driver, 둘째이름);
      await verify('[남의 프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await verify('동작 버튼이 [Request to follow]로 표시된다', await 프로필.동작버튼글읽기(), 'Request to follow');
    });
  });

  await test.case(FN_PROFILE_009, async () => {
    await test.step('두 번째 사용자만 일반 회원을 팔로우하는 상태로 맞추기', async () => {
      await 팔로우하기(회원, 둘째이름, false);
      await 팔로우하기(둘째, 사용자명(회원.아이디));
      await 남의프로필열기(driver, 둘째이름);
      await verify('[남의 프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
    });
    await test.step('두 번째 사용자 프로필 [Request to follow] 버튼 선택', async () => {
      await 프로필.동작버튼누르기();
      await verify('동작 버튼이 [Cancel request]로 변경된다', await 프로필.동작버튼글바뀔때까지('Request to follow'), 'Cancel request');
    });
  });
});
