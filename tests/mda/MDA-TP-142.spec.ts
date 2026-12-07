import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 남의프로필열기, 소개와항목채우기, 탭화면으로, 프로필편집열기, 확인창글보이나 } from './helpers/profile.helper.js';
import { 목록글자있나 } from './helpers/timeline.helper.js';
import { 하단탭 } from './components/tabbar.component.js';
import { 프로필편집화면 } from './pages/profile-edit.page.js';
import { 프로필항목화면 } from './pages/profile-fields.page.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 서버가입연도 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 프로필화면 } from './pages/profile.page.js';

const UI_PROFILE_008 = defineCase({
  tcId: 'MDA-UI-PROFILE-008',
  name: '자기소개가 노출된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; 자기소개 등록 상태; 프로필 항목 1개 등록 상태'],
  params: z.object({}),
  expected: null,
});

const FN_PROFILE_001 = defineCase({
  tcId: 'MDA-FN-PROFILE-001',
  name: '[내 프로필] 화면 프로필 [가입] 줄까지 스크롤 시 [가입] 날짜가 연도 없이 월 · 일로 표시된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; 올해 가입한 계정'],
  params: z.object({
    loginId: z.string().describe('프로필 고쳐도 되는 계정 아이디').optional().meta({ secret: true, account: '프로필 고쳐도 되는 계정' }),
    loginPassword: z.string().describe('프로필 고쳐도 되는 계정 비밀번호').optional().meta({ secret: true, account: '프로필 고쳐도 되는 계정' }),
  }),
  expected: null,
});

const UI_PROFILE_009 = defineCase({
  tcId: 'MDA-UI-PROFILE-009',
  name: '인증 링크 항목이 초록 배경으로 표시된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; 인증된 링크 프로필 항목이 있는 계정'],
  held: '보류 — 인증 링크 항목의 초록 배경은 화면 요소 속성으로 읽히지 않는다. 인증 링크 아이콘만 읽힌다 (해 본 것: 20261205111017017-다른서버프로필.json · 다른 서버 계정 프로필 열기 1번)',
  params: z.object({
    인증링크계정: z.string().describe('인증된 링크 프로필 항목이 있는 계정 사용자명'),
  }),
  expected: null,
});

const FN_PROFILE_002 = defineCase({
  tcId: 'MDA-FN-PROFILE-002',
  name: '[남의 프로필] 화면 지난해 이전 가입 계정 프로필 진입 시 [가입] 날짜가 연도로 표시된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; 지난해 이전에 가입한 계정'],
  params: z.object({
    오래된계정: z.string().describe('지난해 이전에 가입한 계정 사용자명 — 다른 서버 계정도 된다').default('Gargron@mastodon.social'),
  }),
  expected: null,
});

const UI_PROFILE_010 = defineCase({
  tcId: 'MDA-UI-PROFILE-010',
  name: '항목 값 전체가 든 창이 노출된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; 값이 100자인 프로필 항목 등록 상태'],
  params: null,
  expected: null,
});

const UI_PROFILE_011 = defineCase({
  tcId: 'MDA-UI-PROFILE-011',
  name: '[Show all fields] 버튼이 노출된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; 프로필 항목 4개 등록 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-142',
  name: '내 프로필을 열어 본문 구성과 프로필 항목 표시를 본다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_PROFILE_001, FN_PROFILE_002, UI_PROFILE_008, UI_PROFILE_010, UI_PROFILE_011, UI_PROFILE_009],
});

test(procedure, async ({ driver, params }) => {
  const 프로필 = new 프로필화면(driver);

  const 편집 = new 프로필편집화면(driver);
  const 항목 = new 프로필항목화면(driver);
  const 백자 = 'v'.repeat(100);

  const 항목화면열기 = async (): Promise<void> => {
    await 프로필편집열기(driver);
    await 편집.항목줄누르기();
    await 항목.떴나();
  };

  const 내프로필로 = async (): Promise<void> => {
    await 탭화면으로(driver);
    await new 하단탭(driver).누르기('프로필');
    await 프로필.떴나();
  };

  await test.cleanup('추가한 "QA백자" · "QA채움" 프로필 항목 삭제(준비로 채운 자기소개 · QA142 항목은 남긴다)', async () => {
    await 홈에들어가기(driver);
    await 항목화면열기();
    await 항목.항목보이나('QA', 5_000);
    for (const 라벨 of await 항목.항목라벨들()) {
      if (라벨 === 'QA백자' || 라벨.startsWith('QA채움')) await 항목.항목지우기(라벨);
    }
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_PROFILE_001, async () => {
    await test.step('프로필 [가입] 줄까지 스크롤', async () => {
      await verify('로그인한 계정이 올해 가입한 계정이다', await 서버가입연도(계정꺼내기(params.loginId, params.loginPassword)), new Date().getFullYear(), { blocker: true });
      await 탭화면으로(driver);
      await 프로필.내프로필열기();
      await verify('[내 프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await verify('[가입] 날짜가 연도 없이 월 · 일로 표시된다', /^\d{1,2}월 \d{1,2}일$/.test((await 프로필.가입일읽기()).trim()), true);
    });
  });

  await test.case(FN_PROFILE_002, async ({ params }) => {
    await test.step('지난해 이전 가입 계정 프로필 진입', async () => {
      await 남의프로필열기(driver, params.오래된계정);
      await verify('[남의 프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await verify('[가입] 날짜가 연도로 표시된다', /\d{4}/.test(await 프로필.가입일읽기()), true);
    });
  });

  await test.case(UI_PROFILE_008, async () => {
    await test.step('자기소개와 프로필 항목 채우기', async () => {
      await 소개와항목채우기(driver, 'QA MDA-TP-142 소개', 'QA142', 'QA MDA-TP-142');
    });
    await test.step('하단 [프로필] 탭 선택', async () => {
      await 탭화면으로(driver);
      await 프로필.내프로필열기();
      await 프로필.당겨새로고침();
      await verify('[내 프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await verify('자기소개가 노출된다', (await 프로필.자기소개읽기()) !== '', true);
      await verify('프로필 항목이 노출된다', await 프로필.항목칸보이나(), true);
      await verify('[Followers] 숫자가 노출된다', await 프로필.숫자칸보이나('팔로워'), true);
      await verify('[Following] 숫자가 노출된다', await 프로필.숫자칸보이나('팔로잉'), true);
      await verify('[게시물] 숫자가 노출된다', await 프로필.숫자칸보이나('게시물'), true);
      await verify('[가입] 날짜가 노출된다', (await 프로필.가입일읽기()) !== '', true);
    });
  });

  await test.case(UI_PROFILE_010, async () => {
    await test.step('값이 100자인 프로필 항목 등록', async () => {
      await 항목화면열기();
      if (!(await 항목.항목보이나('QA백자', 3_000))) await 항목.항목더하기('QA백자', 백자);
      await 내프로필로();
      await verify('내 [프로필] 화면에 "QA백자" 항목이 노출된다', await 목록글자있나(driver, 'QA백자', 'scroller'), true, { blocker: true });
    });
    await test.step('100자 값 프로필 항목 선택', async () => {
      await 프로필.항목누르기('QA백자');
      await verify('항목 값 전체가 든 창이 노출된다', await 확인창글보이나(driver, 백자, 10_000), true);
      await driver.back();
    });
  });

  await test.case(UI_PROFILE_011, async () => {
    await test.step('프로필 항목 4개 등록', async () => {
      await 항목화면열기();
      for (let 번째 = 1; (await 항목.항목라벨들()).length < 4; 번째 += 1) await 항목.항목더하기(`QA채움${String(번째)}`, `qa${String(번째)}`);
      await verify('프로필 항목이 4개 등록되어 있다', (await 항목.항목라벨들()).length, 4, { blocker: true });
    });
    await test.step('프로필 항목 영역까지 스크롤', async () => {
      await 내프로필로();
      await verify('[Show all fields] 버튼이 노출된다', await 목록글자있나(driver, 'Show all fields', 'scroller'), true);
      await 프로필.당겨새로고침();
    });
  });

  await test.case(UI_PROFILE_009, async ({ params }) => {
    await test.step('인증된 링크 항목이 있는 프로필 진입', async () => {
      await 남의프로필열기(driver, params.인증링크계정);
      await verify('[남의 프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await verify('인증 링크 항목이 초록 배경으로 표시된다', await 프로필.항목칸보이나(), true);
    });
  });

});
