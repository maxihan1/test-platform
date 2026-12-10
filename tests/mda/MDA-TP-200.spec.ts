import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 될때까지 } from '@platform/kit/parts';
import { z } from 'zod';

import { 추천줄읽기, 팔로잉모두풀기 } from './helpers/invite-onboard.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 서버검색포함, 서버발견허용, 서버팔로잉수 } from './helpers/mastodon-api.helper.js';
import { 목록앞글자모아세기 } from './helpers/onboarding.helper.js';
import { 누르고진행창글읽기, 발견설정켜두기, 서버창글들, 첫사용안내열기, 첫사용프로필설정열기 } from './helpers/signup.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 홈피드꾸미기화면 } from './pages/onboarding-follow.page.js';
import { 프로필설정화면 } from './pages/onboarding-profile.page.js';

const UI_ONBOARD_011 = defineCase({
  tcId: 'MDA-UI-ONBOARD-011',
  name: '추천 계정 줄마다 [팔로우] 버튼이 노출된다',
  platforms: ['android'],
  precondition: ['[내게 맞는 홈 피드 꾸미기] 화면'],
  params: z.object({
    loginId: z.string().describe('가입 직후 계정 아이디').optional().meta({ secret: true, account: '가입 직후 계정' }),
    loginPassword: z.string().describe('가입 직후 계정 비밀번호').optional().meta({ secret: true, account: '가입 직후 계정' }),
  }),
  expected: null,
});

const FN_ONBOARD_026 = defineCase({
  tcId: 'MDA-FN-ONBOARD-026',
  name: '[내게 맞는 홈 피드 꾸미기] 화면 [모두 팔로우] 버튼 선택 시 "팔로우 중인 사용자…" 진행 창이 노출된다',
  platforms: ['android'],
  precondition: ['[내게 맞는 홈 피드 꾸미기] 화면'],
  params: z.object({}),
  expected: null,
});

const FN_ONBOARD_027 = defineCase({
  tcId: 'MDA-FN-ONBOARD-027',
  name: '[프로필 설정] 화면 발견 가능 스위치 끈 뒤 [다음] 버튼 선택 시 가입 직후 계정의 탐색 노출 설정이 꺼짐으로 조회된다',
  platforms: ['android'],
  precondition: ['[프로필 설정] 화면'],
  params: z.object({}),
  expected: null,
});

const FN_ONBOARD_024 = defineCase({
  tcId: 'MDA-FN-ONBOARD-024',
  name: '[내게 맞는 홈 피드 꾸미기] 화면 추천 계정 목록 끝까지 스크롤 시 추천 계정이 40명 표시된다',
  platforms: ['android'],
  precondition: ['[내게 맞는 홈 피드 꾸미기] 화면', '추천 대상 계정 40명'],
  techniques: ['경계값 분석'],
  held: '보류 — 준비 불가(환경 한계): 추천 대상 계정 40명 — 추천 대상은 웹 관리 화면에만 있는 서버 설정이고 시드는 42명이다 (해 본 것: 20261208013427955-둘러보기-추천계정-끝까지.json · 둘러보기 [추천] 탭을 끝까지 밀어 추천 계정 보기 1번)',
  params: z.object({}),
  expected: null,
});

const FN_ONBOARD_025 = defineCase({
  tcId: 'MDA-FN-ONBOARD-025',
  name: '[내게 맞는 홈 피드 꾸미기] 화면 추천 대상 41명 상태에서 추천 계정 목록 끝까지 스크롤 시 추천 계정이 40명 표시된다',
  platforms: ['android'],
  precondition: ['[내게 맞는 홈 피드 꾸미기] 화면', '추천 대상 계정 41명'],
  techniques: ['경계값 분석'],
  held: '보류 — 준비 불가(환경 한계): 추천 대상 계정 41명 — 추천 대상은 웹 관리 화면에만 있는 서버 설정이고 시드는 42명이다 (해 본 것: 20261208013427955-둘러보기-추천계정-끝까지.json · 둘러보기 [추천] 탭을 끝까지 밀어 추천 계정 보기 1번)',
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-200',
  name: '첫 사용 안내 — 팔로우 추천 목록을 보고 모두 팔로우로 프로필 설정에 가서 발견 가능을 끈다',
  platforms: ['android'],
  precondition: ['가입 직후 계정 로그인 상태'],
  keepAppData: true,
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  cases: [UI_ONBOARD_011, FN_ONBOARD_026, FN_ONBOARD_027, FN_ONBOARD_024, FN_ONBOARD_025],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 꾸미기 = new 홈피드꾸미기화면(driver);
  const 프로필설정 = new 프로필설정화면(driver);

  await test.cleanup('모두 팔로우로 팔로우한 계정 풀기 · 발견 설정 두 스위치 켜 두기', async () => {
    await 팔로잉모두풀기(driver, 회원);
    if (!(await 서버발견허용(회원)) || !(await 서버검색포함(회원))) await 발견설정켜두기(driver, 회원.아이디);
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    await verify('가입 직후 계정 로그인 상태', await new 홈화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(UI_ONBOARD_011, async () => {
    await test.step('추천 계정 목록 영역 진입', async () => {
      await 첫사용안내열기(driver);
      await verify('[내게 맞는 홈 피드 꾸미기] 화면', await 꾸미기.떴나(), true, { blocker: true });
      const 줄 = await 추천줄읽기(driver);
      if (줄.계정.length === 0) await verify.unread('추천 계정 줄마다 [팔로우] 버튼이 노출된다', '추천 계정 줄이 안 그려졌다');
      await verify('추천 계정 줄마다 [팔로우] 버튼이 노출된다', 줄.버튼.join(', '), 줄.계정.map(() => '팔로우').join(', '));
    });
  });

  await test.case(FN_ONBOARD_026, async () => {
    await test.step('[모두 팔로우] 버튼 선택', async () => {
      await 첫사용안내열기(driver);
      await verify('[내게 맞는 홈 피드 꾸미기] 화면', await 꾸미기.떴나(), true, { blocker: true });
      const 팔로잉전 = await 서버팔로잉수(회원);
      const 진행창글 = await 누르고진행창글읽기(driver, async () => 꾸미기.모두팔로우누르기());
      const 설정뜸 = await 프로필설정.떴나(30_000);
      let 팔로잉후 = 팔로잉전;
      await 될때까지(driver, async () => {
        팔로잉후 = await 서버팔로잉수(회원);
        return 팔로잉후 > 팔로잉전;
      }, 15_000);
      await verify('서버의 가입 직후 계정 팔로잉 수가 늘어난다', 팔로잉후 > 팔로잉전, true);
      await verify('[프로필 설정] 화면으로 이동한다', 설정뜸, true);
      if (진행창글 === '') await verify.unread('"팔로우 중인 사용자…" 진행 창이 노출된다', '[모두 팔로우] 버튼을 누른 직후 진행 창이 금방 닫혀 글을 못 읽었다');
      else await verify('"팔로우 중인 사용자…" 진행 창이 노출된다', 진행창글, '팔로우 중인 사용자…');
    });
  });

  await test.case(FN_ONBOARD_027, async () => {
    await test.step('발견 가능 스위치 끈 뒤 [다음] 버튼 선택', async () => {
      await 첫사용프로필설정열기(driver);
      await verify('[프로필 설정] 화면', await 프로필설정.떴나(), true, { blocker: true });
      await 프로필설정.발견스위치누르기();
      if ((await 서버창글들(driver, 3_000)).length > 0) await driver.back();
      await verify('[내 프로필을 발견 가능하도록 설정] 스위치가 꺼짐 상태로 표시된다', await 프로필설정.발견켜졌나(), false);
      await 프로필설정.다음눌러홈으로();
      let 탐색노출 = true;
      await 될때까지(driver, async () => {
        탐색노출 = await 서버발견허용(회원);
        return !탐색노출;
      }, 15_000);
      await verify('가입 직후 계정의 탐색 노출 설정이 꺼짐으로 조회된다', 탐색노출, false);
      let 검색포함 = true;
      await 될때까지(driver, async () => {
        검색포함 = await 서버검색포함(회원);
        return !검색포함;
      }, 15_000);
      await verify('가입 직후 계정의 검색 포함 설정이 꺼짐으로 조회된다', 검색포함, false);
    });
  });

  await test.case(FN_ONBOARD_024, async () => {
    await test.step('추천 계정 목록 끝까지 스크롤', async () => {
      await 첫사용안내열기(driver);
      await verify('[내게 맞는 홈 피드 꾸미기] 화면', await 꾸미기.떴나(), true, { blocker: true });
      await verify('추천 계정이 40명 표시된다', await 목록앞글자모아세기(driver, '@', 20), 40);
    });
  });

  await test.case(FN_ONBOARD_025, async () => {
    await test.step('추천 대상 41명 상태에서 추천 계정 목록 끝까지 스크롤', async () => {
      await 첫사용안내열기(driver);
      await verify('[내게 맞는 홈 피드 꾸미기] 화면', await 꾸미기.떴나(), true, { blocker: true });
      await verify('추천 계정이 40명 표시된다', await 목록앞글자모아세기(driver, '@', 20), 40);
    });
  });
});
