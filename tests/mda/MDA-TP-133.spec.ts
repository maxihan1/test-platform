import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 남의프로필열기, 탭화면으로 } from './helpers/profile.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 프로필화면 } from './pages/profile.page.js';

const UI_PROFILE_027 = defineCase({
  tcId: 'MDA-UI-PROFILE-027',
  name: '동작 버튼이 [프로필 편집]으로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const UI_PROFILE_020 = defineCase({
  tcId: 'MDA-UI-PROFILE-020',
  name: 'dn_len20 프로필 동작 버튼이 [팔로우]로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원과 시드 dn_len20 사이 팔로우 관계 없음'],
  params: z.object({}),
  expected: null,
});

const UI_PROFILE_022 = defineCase({
  tcId: 'MDA-UI-PROFILE-022',
  name: '동작 버튼이 [Cancel request]로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 시드 yuna_locked 에 팔로우 요청 대기 상태'],
  params: z.object({}),
  expected: null,
});

const UI_PROFILE_024 = defineCase({
  tcId: 'MDA-UI-PROFILE-024',
  name: '동작 버튼이 [맞팔로우]로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 fan_ryu 만 일반 회원을 팔로우하는 상태'],
  params: z.object({}),
  expected: null,
});

const UI_PROFILE_025 = defineCase({
  tcId: 'MDA-UI-PROFILE-025',
  name: '동작 버튼이 [팔로우 해제]로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 시드 daily_woo 팔로우 상태'],
  params: z.object({}),
  expected: null,
});

const UI_PROFILE_026 = defineCase({
  tcId: 'MDA-UI-PROFILE-026',
  name: '동작 버튼이 [차단 해제]로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 시드 troll_kim 차단 상태'],
  params: z.object({}),
  expected: null,
});

const FN_PROFILE_010 = defineCase({
  tcId: 'MDA-FN-PROFILE-010',
  name: '[남의 프로필] 화면 blocker_baek 프로필 진입 시 동작 버튼이 비활성화된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 blocker_baek 이 일반 회원을 차단한 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const UI_PROFILE_021 = defineCase({
  tcId: 'MDA-UI-PROFILE-021',
  name: '잠긴 계정 프로필 동작 버튼이 [팔로우]로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원과 팔로우 관계가 없는 잠긴 계정'],
  held: '보류 — 일반 회원과 관계가 없는 잠긴 계정 시드 없음 (해 본 것: 20261205105614812-시드프로필팔로잉.json · 시드 프로필 검색 1번)',
  params: z.object({}),
  expected: null,
});

const FN_PROFILE_011 = defineCase({
  tcId: 'MDA-FN-PROFILE-011',
  name: '[남의 프로필] 화면 정지된 계정 프로필 진입 시 동작 버튼이 비활성화된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 서버에서 정지된 계정'],
  techniques: ['동등 분할'],
  held: '보류 — 테스트 계정 없음 — 관리자 계정은 웹 로그인이 2단계 인증 화면에 머물러 토큰을 못 받는다',
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-133',
  name: '관계가 다른 계정의 프로필을 차례로 열어 동작 버튼 문구를 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_PROFILE_027, UI_PROFILE_020, UI_PROFILE_022, UI_PROFILE_024, UI_PROFILE_025, UI_PROFILE_026, FN_PROFILE_010, UI_PROFILE_021, FN_PROFILE_011],
});

test(procedure, async ({ driver }) => {
  const 프로필 = new 프로필화면(driver);

  await test.cleanup('치울 것 없음(프로필을 열어 보기만 한다)', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_PROFILE_027, async () => {
    await test.step('하단 [프로필] 탭 선택', async () => {
      await 탭화면으로(driver);
      await verify('하단 [프로필] 탭이 노출된다', await 프로필.탭바.보이나('프로필'), true, { blocker: true });
      await 프로필.내프로필열기();
      await verify('동작 버튼이 [프로필 편집]으로 표시된다', await 프로필.동작버튼글읽기(), '프로필 편집');
    });
  });

  await test.case(UI_PROFILE_020, async () => {
    await test.step('dn_len20 프로필 진입', async () => {
      await 남의프로필열기(driver, 'dn_len20');
      await verify('[남의 프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await verify('dn_len20 프로필 동작 버튼이 [팔로우]로 표시된다', await 프로필.동작버튼글읽기(), '팔로우');
    });
  });

  await test.case(UI_PROFILE_022, async () => {
    await test.step('yuna_locked 프로필 진입', async () => {
      await 남의프로필열기(driver, 'yuna_locked');
      await verify('[남의 프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await verify('동작 버튼이 [Cancel request]로 표시된다', await 프로필.동작버튼글읽기(), 'Cancel request');
    });
  });

  await test.case(UI_PROFILE_024, async () => {
    await test.step('fan_ryu 프로필 진입', async () => {
      await 남의프로필열기(driver, 'fan_ryu');
      await verify('[남의 프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await verify('동작 버튼이 [맞팔로우]로 표시된다', await 프로필.동작버튼글읽기(), '맞팔로우');
    });
  });

  await test.case(UI_PROFILE_025, async () => {
    await test.step('daily_woo 프로필 진입', async () => {
      await 남의프로필열기(driver, 'daily_woo');
      await verify('[남의 프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await verify('동작 버튼이 [팔로우 해제]로 표시된다', await 프로필.동작버튼글읽기(), '팔로우 해제');
    });
  });

  await test.case(UI_PROFILE_026, async () => {
    await test.step('troll_kim 프로필 진입', async () => {
      await 남의프로필열기(driver, 'troll_kim');
      await verify('[남의 프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await verify('동작 버튼이 [차단 해제]로 표시된다', await 프로필.동작버튼글읽기(), '차단 해제');
    });
  });

  await test.case(FN_PROFILE_010, async () => {
    await test.step('blocker_baek 프로필 진입', async () => {
      await 남의프로필열기(driver, 'blocker_baek');
      await verify('[남의 프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await verify('동작 버튼이 비활성화된다', await 프로필.동작버튼켜졌나(), false);
    });
  });

  await test.case(UI_PROFILE_021, async () => {
    await test.step('관계 없는 잠긴 계정 프로필 진입', async () => {
      await verify('[남의 프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await verify('잠긴 계정 프로필 동작 버튼이 [팔로우]로 표시된다', await 프로필.동작버튼글읽기(), '팔로우');
    });
  });

  await test.case(FN_PROFILE_011, async () => {
    await test.step('정지된 계정 프로필 진입', async () => {
      await verify('[남의 프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await verify('동작 버튼이 비활성화된다', await 프로필.동작버튼켜졌나(), false);
    });
  });
});
