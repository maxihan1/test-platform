import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 될때까지 } from '@platform/kit/parts';
import { z } from 'zod';

import { 사용자명 } from './helpers/app.helper.js';

import { 홈피드로돌아가기, 탭설명읽기 } from './helpers/signup.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 계정전환시트 } from './pages/account-switcher.page.js';
import { 둘러보기화면 } from './pages/explore.page.js';
import { 홈화면 } from './pages/home.page.js';
import { 알림화면 } from './pages/notifications.page.js';
import { 프로필화면 } from './pages/profile.page.js';
import { 설정화면 } from './pages/settings.page.js';

const UI_TAB_001 = defineCase({
  tcId: 'MDA-UI-TAB-001',
  name: '하단 [홈] 탭이 선택 상태로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const UI_TAB_003 = defineCase({
  tcId: 'MDA-UI-TAB-003',
  name: '[프로필] 탭 아이콘에 일반 회원 아바타가 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [홈] 화면'],
  params: z.object({}),
  expected: null,
});

const UI_TAB_002 = defineCase({
  tcId: 'MDA-UI-TAB-002',
  name: '[둘러보기] 탭의 접근성 설명이 "검색" 으로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [홈] 화면'],
  params: z.object({}),
  expected: null,
});

const FN_TAB_001 = defineCase({
  tcId: 'MDA-FN-TAB-001',
  name: '[홈] 화면 하단 [홈] 탭 선택 시 홈 타임라인이 노출된다',
  platforms: ['android'],
  smoke: true,
  precondition: ['일반 회원 로그인 상태; [알림] 화면'],
  params: z.object({}),
  expected: null,
});

const FN_TAB_002 = defineCase({
  tcId: 'MDA-FN-TAB-002',
  name: '[둘러보기] 화면 하단 [둘러보기] 탭 선택 시 둘러보기와 검색 화면이 노출된다',
  platforms: ['android'],
  smoke: true,
  precondition: ['일반 회원 로그인 상태; [홈] 화면'],
  params: z.object({}),
  expected: null,
});

const FN_TAB_003 = defineCase({
  tcId: 'MDA-FN-TAB-003',
  name: '[알림] 화면 하단 [알림] 탭 선택 시 알림 목록 화면이 노출된다',
  platforms: ['android'],
  smoke: true,
  precondition: ['일반 회원 로그인 상태; [홈] 화면'],
  params: z.object({}),
  expected: null,
});

const FN_TAB_005 = defineCase({
  tcId: 'MDA-FN-TAB-005',
  name: '[프로필] 화면 하단 [프로필] 탭 선택 시 qa_user1 프로필 화면이 노출된다',
  platforms: ['android'],
  smoke: true,
  precondition: ['일반 회원 로그인 상태; [홈] 화면'],
  params: z.object({}),
  expected: null,
});

const FN_TAB_006 = defineCase({
  tcId: 'MDA-FN-TAB-006',
  name: '[홈] 화면 하단 [프로필] 탭 길게 선택 시 계정 전환 시트가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [홈] 화면'],
  params: z.object({}),
  expected: null,
});

const FN_HOME_005 = defineCase({
  tcId: 'MDA-FN-HOME-005',
  name: '[홈] 화면 하단 [홈] 탭 다시 선택 시 홈 목록이 맨 위로 이동한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [홈] 화면; 홈 목록 아래로 스크롤한 상태'],
  params: z.object({}),
  expected: null,
});

const FN_HOME_010 = defineCase({
  tcId: 'MDA-FN-HOME-010',
  name: '[설정] 화면 [홈] 화면 설정 아이콘 선택 시 [설정] 화면이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [홈] 화면'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-105',
  name: '하단 탭을 차례로 눌러 화면마다 열어 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_TAB_001, UI_TAB_003, UI_TAB_002, FN_TAB_001, FN_TAB_002, FN_TAB_003, FN_TAB_005, FN_TAB_006, FN_HOME_005, FN_HOME_010],
});

test(procedure, async ({ driver, params }) => {
  const 홈 = new 홈화면(driver);

  await test.cleanup('치울 것 없음', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_TAB_001, async () => {
    await test.step('로그인된 채 [홈] 화면 진입', async () => {
      await verify('[홈] 화면 글쓰기 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
      await verify('하단 [홈] 탭이 선택 상태로 표시된다', await 홈.탭.선택됐나('홈'), true);
    });
  });

  await test.case(UI_TAB_003, async () => {
    await test.step('하단 [프로필] 탭 영역 진입', async () => {
      await 홈피드로돌아가기(driver);
      await verify('[홈] 화면 글쓰기 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
      await verify('[프로필] 탭 아이콘에 일반 회원 아바타가 표시된다', await 홈.프로필탭아바타보이나(), true);
    });
  });

  await test.case(UI_TAB_002, async () => {
    await test.step('하단 탭 영역 진입', async () => {
      await 홈피드로돌아가기(driver);
      await verify('[홈] 화면 글쓰기 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
      await verify('[둘러보기] 탭의 접근성 설명이 "검색" 으로 표시된다', await 탭설명읽기(driver, 'search'), '검색');
    });
  });

  await test.case(FN_TAB_001, async () => {
    await test.step('[알림] 화면 진입', async () => {
      await 홈피드로돌아가기(driver);
      await new 알림화면(driver).열기();
      await verify('[알림] 화면이 노출된다', await new 알림화면(driver).떴나(), true, { blocker: true });
    });
    await test.step('하단 [홈] 탭 선택', async () => {
      await 홈.탭.누르기('홈');
      await verify('홈 타임라인이 노출된다', await 홈.떴나(), true);
    });
  });

  await test.case(FN_TAB_002, async () => {
    await test.step('하단 [둘러보기] 탭 선택', async () => {
      await 홈피드로돌아가기(driver);
      await verify('[홈] 화면 글쓰기 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
      await 홈.탭.누르기('검색');
      const 둘러보기 = new 둘러보기화면(driver);
      await verify('둘러보기와 검색 화면이 노출된다', (await 둘러보기.떴나()) && (await 둘러보기.검색창보이나()), true);
    });
  });

  await test.case(FN_TAB_003, async () => {
    await test.step('하단 [알림] 탭 선택', async () => {
      await 홈피드로돌아가기(driver);
      await verify('[홈] 화면 글쓰기 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
      await 홈.탭.누르기('알림');
      await verify('알림 목록 화면이 노출된다', await new 알림화면(driver).떴나(), true);
    });
  });

  await test.case(FN_TAB_005, async () => {
    await test.step('하단 [프로필] 탭 선택', async () => {
      await 홈피드로돌아가기(driver);
      await verify('[홈] 화면 글쓰기 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
      await 홈.탭.누르기('프로필');
      const 프로필 = new 프로필화면(driver);
      await verify('qa_user1 프로필 화면이 노출된다', (await 프로필.떴나()) && (await 프로필.계정이름읽기()).includes(사용자명(params.loginId ?? '')), true);
    });
  });

  await test.case(FN_TAB_006, async () => {
    await test.step('하단 [프로필] 탭 길게 선택', async () => {
      await 홈피드로돌아가기(driver);
      await verify('[홈] 화면 글쓰기 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
      const 시트 = new 계정전환시트(driver);
      await 시트.프로필탭에서열기();
      await verify('계정 전환 시트가 노출된다', await 시트.떴나(), true);
    });
  });

  await test.case(FN_HOME_005, async () => {
    let 첫글 = '';
    await test.step('홈 목록 아래로 스크롤', async () => {
      await 홈피드로돌아가기(driver);
      await verify('[홈] 화면 글쓰기 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
      첫글 = (await 홈.보이는본문들())[0] ?? '';
      await 홈.아래로굴리기();
      await 홈.아래로굴리기();
      await 홈.아래로굴리기();
      await verify('홈 맨 위 글이 화면에서 벗어난다', (await 홈.글보이나(첫글)), false, { blocker: true });
    });
    await test.step('하단 [홈] 탭 다시 선택', async () => {
      await 홈.탭.누르기('홈');
      await verify('홈 목록이 맨 위로 이동한다', await 될때까지(driver, async () => 홈.글보이나(첫글), 10_000), true);
    });
  });

  await test.case(FN_HOME_010, async () => {
    await test.step('[홈] 화면 설정 아이콘 선택', async () => {
      await 홈피드로돌아가기(driver);
      await verify('[홈] 화면 글쓰기 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
      const 설정 = new 설정화면(driver);
      await 설정.홈에서열기();
      await verify('[설정] 화면이 노출된다', await 설정.떴나(), true);
    });
  });
});
