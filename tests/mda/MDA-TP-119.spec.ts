import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 될때까지, 뒤로보냈다오기, 먼저뜨는것 } from '@platform/kit/parts';
import { z } from 'zod';

import { 하단탭 } from './components/tabbar.component.js';
import { 누르고진행창글읽기, 발견설정켜두기, 첫사용프로필설정열기, 홈한번만떴나 } from './helpers/signup.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 서버검색포함, 서버발견허용, 서버표시이름 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 홈피드꾸미기화면 } from './pages/onboarding-follow.page.js';
import { 프로필설정화면 } from './pages/onboarding-profile.page.js';
import { 프로필화면 } from './pages/profile.page.js';
import { 서버고르기화면 } from './pages/server-pick.page.js';

const FN_ONBOARD_018 = defineCase({
  tcId: 'MDA-FN-ONBOARD-018',
  name: '[프로필 설정] 화면 이름 입력칸에 "QA 신규" 입력 후 [다음] 버튼 선택 시 [홈] 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['가입 직후 계정 로그인 상태; [프로필 설정] 화면'],
  params: z.object({
    loginId: z.string().describe('가입 직후 계정 아이디').optional().meta({ secret: true, account: '가입 직후 계정' }),
    loginPassword: z.string().describe('가입 직후 계정 비밀번호').optional().meta({ secret: true, account: '가입 직후 계정' }),
    이름: z.string().min(1).max(30).describe('넣을 이름 — 30자까지').default('QA 신규'),
  }),
  expected: null,
});

const FN_ONBOARD_021 = defineCase({
  tcId: 'MDA-FN-ONBOARD-021',
  name: '[프로필 설정] 화면 [프로필 설정] 화면 [다음] 버튼 선택 시 "저장 중..." 문구가 노출된다',
  platforms: ['android'],
  precondition: ['[프로필 설정] 화면'],
  params: z.object({}),
  expected: null,
});

const FN_ONBOARD_012 = defineCase({
  tcId: 'MDA-FN-ONBOARD-012',
  name: '[프로필 설정] 화면 이름 입력칸에 "QA 뒤로" 입력 후 기기 뒤로 가기 선택 시 확인 창 없이 [내게 맞는 홈 피드 꾸미기] 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['가입 직후 계정 로그인 상태; [프로필 설정] 화면'],
  techniques: ['오류 추정'],
  params: z.object({}),
  expected: null,
});

const FN_ONBOARD_013 = defineCase({
  tcId: 'MDA-FN-ONBOARD-013',
  name: '[프로필 설정] 화면 이름 입력칸에 "QA 내림" 입력 후 앱을 5초 내렸다 올리기 시 [프로필 설정] 화면 이름 입력칸에 "QA 내림" 이 남아 있다',
  platforms: ['android'],
  precondition: ['가입 직후 계정 로그인 상태; [프로필 설정] 화면'],
  techniques: ['오류 추정'],
  params: z.object({}),
  expected: null,
});

const FN_ONBOARD_019 = defineCase({
  tcId: 'MDA-FN-ONBOARD-019',
  name: '[프로필 설정] 화면 [프로필 설정] 화면 [다음] 버튼 빠르게 두 번 선택 시 [홈] 화면이 1번만 노출된다',
  platforms: ['android'],
  precondition: ['가입 직후 계정 로그인 상태; [프로필 설정] 화면'],
  techniques: ['오류 추정'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-119',
  name: '첫 사용 안내 프로필 설정에 값을 넣고 저장해 홈으로 간다',
  platforms: ['android'],
  precondition: ['가입 직후 계정 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  cases: [FN_ONBOARD_018, FN_ONBOARD_021, FN_ONBOARD_012, FN_ONBOARD_013, FN_ONBOARD_019],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 프로필설정 = new 프로필설정화면(driver);

  await test.cleanup('발견 설정 두 스위치 켜 두기(서버 값이 이미 켜져 있으면 화면은 열지 않는다)', async () => {
    if (!(await 서버발견허용(회원)) || !(await 서버검색포함(회원))) await 발견설정켜두기(driver, 회원.아이디);
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    await verify('가입 직후 계정 로그인 상태', await new 홈화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(FN_ONBOARD_018, async ({ params: 입력 }) => {
    await test.step('이름 입력칸에 "QA 신규" 입력 후 [다음] 버튼 선택', async () => {
      await 첫사용프로필설정열기(driver);
      await verify('[프로필 설정] 화면이 노출된다', await 프로필설정.떴나(), true, { blocker: true });
      await 프로필설정.이름적기(입력.이름);
      await 프로필설정.다음누르기();
      await verify('[홈] 화면으로 이동한다', await new 하단탭(driver).보이나('홈', 30_000), true);
      const 프로필 = new 프로필화면(driver);
      await 프로필.내프로필열기();
      await verify('내 프로필에 이름 "QA 신규" 가 표시된다', await 프로필.표시이름읽기(), 입력.이름);
      await new 하단탭(driver).누르기('홈');
    });
  });

  await test.case(FN_ONBOARD_021, async () => {
    await test.step('[프로필 설정] 화면 [다음] 버튼 선택', async () => {
      await 첫사용프로필설정열기(driver);
      await verify('[프로필 설정] 화면', await 프로필설정.떴나(), true, { blocker: true });
      const 앞이름 = await 서버표시이름(회원);
      const 넣을이름 = 앞이름 === 'QA 저장 확인' ? 'QA 저장 확인 2' : 'QA 저장 확인';
      await verify('저장 전 서버 표시 이름이 넣을 이름과 다르다', 앞이름 !== 넣을이름, true, { blocker: true });
      await 프로필설정.이름적기(넣을이름);
      const 진행창글 = await 누르고진행창글읽기(driver, async () => 프로필설정.다음누르기());
      const 저장됨 = await 될때까지(driver, async () => (await 서버표시이름(회원)) === 넣을이름, 15_000);
      await verify('서버의 가입 직후 계정 표시 이름이 입력한 이름으로 저장된다', 저장됨, true);
      if (진행창글 === '') await verify.unread('"저장 중..." 문구가 노출된다', '[다음] 버튼을 누른 직후 진행 창이 금방 닫혀 글을 못 읽었다');
      await verify('"저장 중..." 문구가 노출된다', 진행창글, '저장 중...');
      await verify('프로필 설정 저장 진행 창 문구 끝이 마침표 세 개다', 진행창글.endsWith('...'), true);
    });
  });

  await test.case(FN_ONBOARD_012, async () => {
    await test.step('이름 입력칸에 "QA 뒤로" 입력 후 기기 뒤로 가기 선택', async () => {
      await 첫사용프로필설정열기(driver);
      await verify('[프로필 설정] 화면이 노출된다', await 프로필설정.떴나(), true, { blocker: true });
      await 프로필설정.이름적기('QA 뒤로');
      await driver.back();
      const 뜬것 = await 먼저뜨는것(driver, { '확인 창': 서버고르기화면.초대창다음, '[내게 맞는 홈 피드 꾸미기] 화면': 홈피드꾸미기화면.다음버튼 }, 10_000);
      await verify('확인 창 없이 [내게 맞는 홈 피드 꾸미기] 화면으로 이동한다', 뜬것 ?? '', '[내게 맞는 홈 피드 꾸미기] 화면');
      if (뜬것 === '확인 창') await driver.back();
    });
  });

  await test.case(FN_ONBOARD_013, async () => {
    await test.step('이름 입력칸에 "QA 내림" 입력 후 앱을 5초 내렸다 올리기', async () => {
      await 첫사용프로필설정열기(driver);
      await verify('[프로필 설정] 화면이 노출된다', await 프로필설정.떴나(), true, { blocker: true });
      await 프로필설정.이름적기('QA 내림');
      await 뒤로보냈다오기(driver, 5);
      await 프로필설정.떴나();
      await verify('[프로필 설정] 화면 이름 입력칸에 "QA 내림" 이 남아 있다', await 프로필설정.이름읽기(), 'QA 내림');
    });
  });

  await test.case(FN_ONBOARD_019, async () => {
    await test.step('[프로필 설정] 화면 [다음] 버튼 빠르게 두 번 선택', async () => {
      await 첫사용프로필설정열기(driver);
      await verify('[프로필 설정] 화면이 노출된다', await 프로필설정.떴나(), true, { blocker: true });
      await 프로필설정.다음두번누르기();
      await verify('[홈] 화면이 1번만 노출된다', await 홈한번만떴나(driver), true);
    });
  });
});
