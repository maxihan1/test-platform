import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 남의알림종되돌리기, 남의프로필열기, 알림종끄기, 알림종켜기, 알림종켜졌나 } from './helpers/profile.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 프로필화면 } from './pages/profile.page.js';
import { 글메뉴 } from './pages/status-menu.page.js';

const UI_PROFILE_014 = defineCase({
  tcId: 'MDA-UI-PROFILE-014',
  name: '[알림 종] 버튼이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 시드 daily_woo 팔로우 상태', '일반 회원 로그인 상태; 일반 회원이 시드 fan_ryu 팔로우 안 함 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const FN_PROFILE_003 = defineCase({
  tcId: 'MDA-FN-PROFILE-003',
  name: '[남의 프로필] 화면 daily_woo 프로필 [알림 종] 버튼 선택 시 "새로운 게시물에 대한 알림을 받을 것입니다." 스낵바가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 daily_woo 알림 종 꺼짐 상태'],
  held: '보류 — 디바이스 실행 4회 내내 Fail("새로운 게시물에 대한 알림을 받을 것입니다." 스낵바가 노출된다) — 디바이스 살펴보기에서도 스낵바 글을 못 봤다 (해 본 것: 20261206050233317-알림종-편집범위-다운로드.json · daily_woo 알림 종 켜고 끄기 각 1번 · 내 글 편집 공개 범위 누르기 1번)',
  params: z.object({}),
  expected: null,
});

const FN_PROFILE_004 = defineCase({
  tcId: 'MDA-FN-PROFILE-004',
  name: '[남의 프로필] 화면 켜진 [알림 종] 버튼 다시 선택 시 "받지 않게 될 것입니다."로 끝나는 스낵바가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 daily_woo 알림 종 켜짐 상태'],
  held: '보류 — 디바이스 실행 4회 내내 Fail("받지 않게 될 것입니다." 스낵바가 노출된다) — 디바이스 살펴보기에서도 스낵바 글을 못 봤다 (해 본 것: 20261206050233317-알림종-편집범위-다운로드.json · daily_woo 알림 종 켜고 끄기 각 1번 · 내 글 편집 공개 범위 누르기 1번)',
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-137',
  name: '팔로우한 계정의 알림 종을 켰다 끈다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_PROFILE_014, FN_PROFILE_003, FN_PROFILE_004],
});

test(procedure, async ({ driver }) => {
  const 프로필 = new 프로필화면(driver);
  const 메뉴 = new 글메뉴(driver);

  await test.cleanup('daily_woo 알림 종 끄기', async () => {
    await 남의알림종되돌리기(driver, 'daily_woo');
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_PROFILE_014, async () => {
    await test.step('daily_woo 프로필 진입', async () => {
      await 남의프로필열기(driver, 'daily_woo');
      await verify('[남의 프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await verify('[알림 종] 버튼이 노출된다', await 프로필.알림종보이나(10_000), true);
    });
    await test.step('fan_ryu 프로필 진입', async () => {
      await 남의프로필열기(driver, 'fan_ryu');
      await verify('fan_ryu 프로필 [동작] 버튼이 노출된다', (await 프로필.동작버튼글읽기()) !== '', true);
      await verify('[알림 종] 버튼이 노출되지 않는다', await 프로필.알림종보이나(0), false);
    });
  });

  await test.case(FN_PROFILE_003, async () => {
    await test.step('daily_woo 프로필 알림 종 꺼짐 상태로 맞추기', async () => {
      await 남의프로필열기(driver, 'daily_woo');
      await 알림종끄기(driver);
      await verify('[알림 종] 버튼이 꺼진 상태로 표시된다', await 알림종켜졌나(driver), false, { blocker: true });
    });
    await test.step('daily_woo 프로필 [알림 종] 버튼 선택', async () => {
      await verify('[남의 프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await 프로필.알림종누르기();
      await verify('"새로운 게시물에 대한 알림을 받을 것입니다." 스낵바가 노출된다', await 메뉴.스낵바읽기(), '새로운 게시물에 대한 알림을 받을 것입니다.');
    });
  });

  await test.case(FN_PROFILE_004, async () => {
    await test.step('daily_woo 프로필 알림 종 켜짐 상태로 맞추기', async () => {
      await 남의프로필열기(driver, 'daily_woo');
      await 알림종켜기(driver);
      await verify('[알림 종] 버튼이 켜진 상태로 표시된다', await 알림종켜졌나(driver), true, { blocker: true });
    });
    await test.step('켜진 [알림 종] 버튼 다시 선택', async () => {
      await verify('[남의 프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await 프로필.알림종누르기();
      await verify('"받지 않게 될 것입니다."로 끝나는 스낵바가 노출된다', (await 메뉴.스낵바읽기()).endsWith('받지 않게 될 것입니다.'), true);
    });
  });
});
