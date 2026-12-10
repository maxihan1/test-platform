import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정조치풀기, 계정조치하기 } from './helpers/admin.helper.js';
import { 사용자명 } from './helpers/app.helper.js';
import { 화면글자포함보이나 } from './helpers/onboarding.helper.js';
import { 사람프로필로, 탭줄로돌아가기, 홈으로 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 팔로우하기 } from './helpers/mastodon-api.helper.js';
import { 계정잠그기 } from './helpers/prep-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 알림화면 } from './pages/notifications.page.js';
import { 프로필화면 } from './pages/profile.page.js';

const FN_STATE_008 = defineCase({
  tcId: 'MDA-FN-STATE-008',
  name: '[프로필] 화면 일반 회원 프로필의 [팔로우] 버튼 선택 시 [팔로우] 버튼이 요청됨 상태로 변경된다',
  platforms: ['android'],
  precondition: ['잠긴 계정인 일반 회원', '두 번째 사용자가 일반 회원을 팔로우하지 않는 상태'],
  params: z.object({
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const FN_STATE_009 = defineCase({
  tcId: 'MDA-FN-STATE-009',
  held: '보류 — 남은 Fail(MDA-FN-STATE-008 에 Blocked — 앞 케이스가 기획서와 다름으로 Fail 한 뒤 이 케이스의 전제 확인이 통과하지 못해 디바이스에서 한 번도 실행되지 못했다)',
  name: '[프로필] 화면 시드 hana_photo 프로필의 [팔로우] 버튼 선택 시 [팔로우] 버튼이 요청됨 상태로 변경된다',
  platforms: ['android'],
  precondition: ['운영자가 두 번째 사용자 계정을 제한한 상태', '두 번째 사용자가 시드 hana_photo 를 팔로우하지 않는 상태'],
  params: z.object({}),
  expected: null,
});

const FN_ROLE_003 = defineCase({
  tcId: 'MDA-FN-ROLE-003',
  name: '[알림] 화면 동결된 계정으로 [알림] 탭 선택 시 알림 목록이 표시되지 않는다',
  platforms: ['android'],
  precondition: ['운영자가 두 번째 사용자 계정을 동결한 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_LOGIN_022 = defineCase({
  tcId: 'MDA-FN-LOGIN-022',
  name: '[홈] 화면 홈 당겨서 새로고침 시 "Your login is currently disabled" 오류 문구가 노출된다',
  platforms: ['android'],
  precondition: ['관리자가 두 번째 사용자를 정지한 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-240',
  name: '두 번째 사용자로 잠긴 회원과 hana_photo 를 팔로우해 보고 운영자가 동결 · 정지한 상태로 앱을 쓴다',
  platforms: ['android'],
  precondition: ['두 번째 사용자 로그인 상태'],
  launchIntent: 로그인된채켜기('user2Id', 'user2Password'),
  keepAppData: true,
  cases: [FN_STATE_008, FN_ROLE_003, FN_LOGIN_022, FN_STATE_009],
});

test(procedure, async ({ driver, params, admin }) => {
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 회원이름 = 사용자명(회원.아이디);
  const 둘째이름 = 사용자명(둘째.아이디);
  const 프로필 = new 프로필화면(driver);
  const 알림 = new 알림화면(driver);
  const 홈 = new 홈화면(driver);

  const 팔로우눌러바뀐글 = async (사용자: string): Promise<string> => {
    await 사람프로필로(driver, 사용자);
    const 이전 = await 프로필.동작버튼글읽기();
    await 프로필.동작버튼누르기();
    return 프로필.동작버튼글바뀔때까지(이전);
  };

  await test.cleanup('두 번째 사용자 제한 · 동결 · 정지 해제, 두 번째 사용자가 보낸 일반 회원 · hana_photo 팔로우 요청 취소, 일반 회원 잠금 해제', async () => {
    await 계정조치풀기(admin, 둘째이름);
    await 팔로우하기(둘째, 회원이름, false);
    await 팔로우하기(둘째, 'hana_photo', false);
    await 계정잠그기(회원, false);
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    await verify('두 번째 사용자 로그인 상태', await 홈.떴나(), true, { blocker: true });
  });

  await test.case(FN_STATE_008, async () => {
    await test.step('일반 회원을 잠긴 계정으로 변경', async () => {
      await verify('잠긴 계정인 일반 회원', await 계정잠그기(회원), true, { blocker: true });
      await 팔로우하기(둘째, 회원이름, false);
    });
    await test.step('일반 회원 프로필의 [팔로우] 버튼 선택', async () => {
      await 사람프로필로(driver, 회원이름);
      await verify('일반 회원 [프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await verify('두 번째 사용자가 일반 회원을 팔로우하지 않는 상태', await 프로필.동작버튼글읽기(), '팔로우', { blocker: true });
      await verify('[팔로우] 버튼이 요청됨 상태로 변경된다', await 팔로우눌러바뀐글(회원이름), '요청됨');
    });
  });

  await test.case(FN_ROLE_003, async () => {
    await test.step('관리 API 로 두 번째 사용자 계정 동결', async () => {
      await 계정조치풀기(admin, 둘째이름);
      const 상태 = await 계정조치하기(admin, 둘째이름, 'disable');
      await verify('운영자가 두 번째 사용자 계정을 동결한 상태', 상태.disabled, true, { blocker: true });
    });
    await test.step('동결된 계정으로 [알림] 탭 선택', async () => {
      await 탭줄로돌아가기(driver);
      await verify('하단 [알림] 탭이 노출된다', await 알림.탭.보이나('알림'), true, { blocker: true });
      await 알림.탭.누르기('알림');
      await verify('알림 목록이 표시되지 않는다', (await 알림.보이는알림글모두()).length, 0);
    });
  });

  await test.case(FN_LOGIN_022, async () => {
    await test.step('관리 API 로 두 번째 사용자 계정 정지', async () => {
      await 계정조치풀기(admin, 둘째이름);
      const 상태 = await 계정조치하기(admin, 둘째이름, 'suspend');
      await verify('관리자가 두 번째 사용자를 정지한 상태', 상태.suspended, true, { blocker: true });
    });
    await test.step('홈 당겨서 새로고침', async () => {
      await 홈으로(driver);
      await verify('[홈] 화면 [새 게시물] 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
      await 홈.당겨서새로고침();
      await verify('"Your login is currently disabled" 오류 문구가 노출된다', await 화면글자포함보이나(driver, 'Your login is currently disabled', 15_000), true);
    });
  });

  await test.case(FN_STATE_009, async () => {
    await test.step('관리 API 로 두 번째 사용자 계정 제한', async () => {
      await 계정조치풀기(admin, 둘째이름);
      const 상태 = await 계정조치하기(admin, 둘째이름, 'silence');
      await verify('운영자가 두 번째 사용자 계정을 제한한 상태', 상태.silenced, true, { blocker: true });
      await 팔로우하기(둘째, 'hana_photo', false);
    });
    await test.step('시드 hana_photo 프로필의 [팔로우] 버튼 선택', async () => {
      await 사람프로필로(driver, 'hana_photo');
      await verify('hana_photo [프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await verify('두 번째 사용자가 시드 hana_photo 를 팔로우하지 않는 상태', ['팔로우', '맞팔로우'].includes(await 프로필.동작버튼글읽기()), true, { blocker: true });
      await verify('[팔로우] 버튼이 요청됨 상태로 변경된다', await 팔로우눌러바뀐글('hana_photo'), '요청됨');
    });
  });
});
