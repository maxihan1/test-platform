import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 남의프로필열기 } from './helpers/profile.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 프로필화면 } from './pages/profile.page.js';

const FN_PROFILE_005 = defineCase({
  tcId: 'MDA-FN-PROFILE-005',
  name: '[남의 프로필] 화면 [‘Media’ tab] 꺼진 계정 프로필 진입 시 [미디어] 탭이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 프로필 고쳐도 되는 계정 [‘Media’ tab] 꺼짐 상태'],
  held: '보류 — 다른 계정의 프로필 탭을 끄는 API 경로가 가이드 · 앱 조작 맵에 없다 (해 본 것: 20261205105533200-내프로필탭보기.json · 내 프로필 탭 보기 1번)',
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    대상계정: z.string().describe('[‘Media’ tab]을 끈 계정 사용자명'),
  }),
  expected: null,
});

const FN_PROFILE_006 = defineCase({
  tcId: 'MDA-FN-PROFILE-006',
  name: '[남의 프로필] 화면 [‘Featured’ tab] 꺼진 계정 프로필 진입 시 [추천] 탭이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 프로필 고쳐도 되는 계정 [‘Featured’ tab] 꺼짐 상태'],
  held: '보류 — 다른 계정의 프로필 탭을 끄는 API 경로가 가이드 · 앱 조작 맵에 없다 (해 본 것: 20261205105533200-내프로필탭보기.json · 내 프로필 탭 보기 1번)',
  params: z.object({
    대상계정: z.string().describe('[‘Featured’ tab]을 끈 계정 사용자명'),
  }),
  expected: null,
});

const FN_PROFILE_007 = defineCase({
  tcId: 'MDA-FN-PROFILE-007',
  name: '[남의 프로필] 화면 두 탭을 모두 끈 계정 프로필 진입 시 프로필 탭 줄이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 프로필 고쳐도 되는 계정 [‘Media’ tab] 꺼짐 상태; 프로필 고쳐도 되는 계정 [‘Featured’ tab] 꺼짐 상태'],
  held: '보류 — 다른 계정의 프로필 탭을 끄는 API 경로가 가이드 · 앱 조작 맵에 없다 (해 본 것: 20261205105533200-내프로필탭보기.json · 내 프로필 탭 보기 1번)',
  params: z.object({
    대상계정: z.string().describe('[‘Media’ tab] · [‘Featured’ tab]을 모두 끈 계정 사용자명'),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-140',
  name: '상대가 프로필 탭을 끈 프로필을 열어 탭 줄을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_PROFILE_005, FN_PROFILE_006, FN_PROFILE_007],
});

test(procedure, async ({ driver }) => {
  const 프로필 = new 프로필화면(driver);

  await test.cleanup('치울 것 없음(남의 프로필을 열어 보기만 한다)', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_PROFILE_005, async ({ params }) => {
    await test.step('[‘Media’ tab] 꺼진 계정 프로필 진입', async () => {
      await 남의프로필열기(driver, params.대상계정);
      await verify('[남의 프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await verify('[미디어] 탭이 노출되지 않는다', await 프로필.탭보이나('미디어', 3_000), false);
    });
  });

  await test.case(FN_PROFILE_006, async ({ params }) => {
    await test.step('[‘Featured’ tab] 꺼진 계정 프로필 진입', async () => {
      await 남의프로필열기(driver, params.대상계정);
      await verify('[남의 프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await verify('[추천] 탭이 노출되지 않는다', await 프로필.탭보이나('추천', 3_000), false);
    });
  });

  await test.case(FN_PROFILE_007, async ({ params }) => {
    await test.step('두 탭을 모두 끈 계정 프로필 진입', async () => {
      await 남의프로필열기(driver, params.대상계정);
      await verify('[남의 프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await verify('프로필 탭 줄이 노출되지 않는다', await 프로필.탭보이나('타임라인', 3_000), false);
    });
  });
});
