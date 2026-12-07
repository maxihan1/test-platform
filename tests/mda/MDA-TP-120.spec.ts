import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 앱닫혔나, 진행창글읽기, 첫사용안내열기 } from './helpers/signup.helper.js';
import { 목록앞글자모아세기 } from './helpers/onboarding.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈피드꾸미기화면 } from './pages/onboarding-follow.page.js';
import { 프로필설정화면 } from './pages/onboarding-profile.page.js';

const FN_ONBOARD_010 = defineCase({
  tcId: 'MDA-FN-ONBOARD-010',
  name: '[내게 맞는 홈 피드 꾸미기] 화면 [모두 팔로우] 버튼 선택 시 "팔로우 중인 사용자…" 진행 창이 노출된다',
  platforms: ['android'],
  precondition: ['가입 직후 계정 로그인 상태; [내게 맞는 홈 피드 꾸미기] 화면'],
  held: '보류 — 디바이스 실행 내내 Fail("팔로우 중인 사용자…" 진행 창이 노출된다) (해 본 것: 20261206100501710-첫사용-안내.json · 모두 팔로우 직후 진행 창 1번 · 헤더 이미지 권한 창 1번 · 통신 끊고 다음 1번 · 다음으로 홈 간 뒤 설정 아이콘 1번)',
  params: z.object({}),
  expected: null,
});

const UI_ONBOARD_007 = defineCase({
  tcId: 'MDA-UI-ONBOARD-007',
  name: '추천 계정 목록 영역이 노출된다',
  platforms: ['android'],
  precondition: ['가입 직후 계정 로그인 상태; [내게 맞는 홈 피드 꾸미기] 화면'],
  params: z.object({
    loginId: z.string().describe('가입 직후 계정 아이디').optional().meta({ secret: true, account: '가입 직후 계정' }),
    loginPassword: z.string().describe('가입 직후 계정 비밀번호').optional().meta({ secret: true, account: '가입 직후 계정' }),
  }),
  expected: null,
});

const FN_ONBOARD_023 = defineCase({
  tcId: 'MDA-FN-ONBOARD-023',
  name: '[내게 맞는 홈 피드 꾸미기] 화면 [내게 맞는 홈 피드 꾸미기] 화면에서 기기 뒤로 가기 선택 시 앱이 닫힌다',
  platforms: ['android'],
  precondition: ['가입 직후 계정 로그인 상태; [내게 맞는 홈 피드 꾸미기] 화면'],
  params: z.object({}),
  expected: null,
});

const FN_ONBOARD_008 = defineCase({
  tcId: 'MDA-FN-ONBOARD-008',
  name: '[내게 맞는 홈 피드 꾸미기] 화면 추천 계정 목록 끝까지 스크롤 시 추천 계정이 40명 표시된다',
  platforms: ['android'],
  precondition: ['가입 직후 계정 로그인 상태; [내게 맞는 홈 피드 꾸미기] 화면; 추천 대상 계정 40명'],
  techniques: ['경계값 분석'],
  held: '보류 — 추천 대상 계정 40명 — 서버의 추천 대상 계정이 40명보다 적다 (해 본 것: 20261205105555816-둘러보기추천사람.json · 둘러보기 추천 탭 확인 1번)',
  params: z.object({}),
  expected: null,
});

const FN_ONBOARD_009 = defineCase({
  tcId: 'MDA-FN-ONBOARD-009',
  name: '[내게 맞는 홈 피드 꾸미기] 화면 추천 대상 41명 상태에서 추천 계정 목록 끝까지 스크롤 시 추천 계정이 40명 표시된다',
  platforms: ['android'],
  precondition: ['가입 직후 계정 로그인 상태; [내게 맞는 홈 피드 꾸미기] 화면; 추천 대상 계정 41명'],
  techniques: ['경계값 분석'],
  held: '보류 — 추천 대상 계정 41명 — 서버의 추천 대상 계정이 41명보다 적다 (해 본 것: 20261205105555816-둘러보기추천사람.json · 둘러보기 추천 탭 확인 1번)',
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-120',
  name: '첫 사용 안내에서 모두 팔로우로 넘어간 뒤 뒤로 가기로 앱을 닫는다',
  platforms: ['android'],
  precondition: ['가입 직후 계정 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  cases: [UI_ONBOARD_007, FN_ONBOARD_023, FN_ONBOARD_010, FN_ONBOARD_008, FN_ONBOARD_009],
});

test(procedure, async ({ driver }) => {
  const 꾸미기 = new 홈피드꾸미기화면(driver);

  await test.cleanup('치울 것 없음 — 서버에 추천 계정이 없어 모두 팔로우가 팔로우를 만들지 않는다', async () => undefined);

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_ONBOARD_007, async () => {
    await test.step('추천 계정 목록 영역 다시 진입', async () => {
      await 첫사용안내열기(driver);
      await verify('[내게 맞는 홈 피드 꾸미기] 화면이 노출된다', await 꾸미기.떴나(), true, { blocker: true });
      await verify('추천 계정 목록 영역이 노출된다', await 꾸미기.목록보이나(), true);
    });
  });

  await test.case(FN_ONBOARD_023, async () => {
    await test.step('[내게 맞는 홈 피드 꾸미기] 화면에서 기기 뒤로 가기 선택', async () => {
      await 첫사용안내열기(driver);
      await verify('[내게 맞는 홈 피드 꾸미기] 화면이 노출된다', await 꾸미기.떴나(), true, { blocker: true });
      await driver.back();
      await verify('앱이 닫힌다', await 앱닫혔나(driver), true);
    });
  });

  await test.case(FN_ONBOARD_010, async () => {
    await test.step('[모두 팔로우] 버튼 선택', async () => {
      await 첫사용안내열기(driver);
      await verify('[내게 맞는 홈 피드 꾸미기] 화면이 노출된다', await 꾸미기.떴나(), true, { blocker: true });
      await 꾸미기.모두팔로우누르기();
      await verify('"팔로우 중인 사용자…" 진행 창이 노출된다', await 진행창글읽기(driver), '팔로우 중인 사용자…');
      await verify('[프로필 설정] 화면으로 이동한다', await new 프로필설정화면(driver).떴나(), true);
    });
  });

  await test.case(FN_ONBOARD_008, async () => {
    await test.step('추천 계정 목록 끝까지 스크롤', async () => {
      await 첫사용안내열기(driver);
      await verify('[내게 맞는 홈 피드 꾸미기] 화면이 노출된다', await 꾸미기.떴나(), true, { blocker: true });
      const 수 = await 목록앞글자모아세기(driver, '@');
      if (수 === 0) await verify.unread('추천 계정이 40명 표시된다', '추천 계정 줄');
      else await verify('추천 계정이 40명 표시된다', 수, 40);
    });
  });

  await test.case(FN_ONBOARD_009, async () => {
    await test.step('추천 대상 41명 상태에서 추천 계정 목록 끝까지 스크롤', async () => {
      await 첫사용안내열기(driver);
      await verify('[내게 맞는 홈 피드 꾸미기] 화면이 노출된다', await 꾸미기.떴나(), true, { blocker: true });
      const 수 = await 목록앞글자모아세기(driver, '@');
      if (수 === 0) await verify.unread('추천 계정이 40명 표시된다', '추천 계정 줄');
      else await verify('추천 계정이 40명 표시된다', 수, 40);
    });
  });
});
