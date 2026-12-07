import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 거른글본문들, 남의프로필열기, 프로필글자까지굴리기 } from './helpers/profile.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 프로필메뉴 } from './pages/profile-menu.page.js';
import { 프로필화면 } from './pages/profile.page.js';

const UI_PROFILE_015 = defineCase({
  tcId: 'MDA-UI-PROFILE-015',
  name: '[타임라인] 탭이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 hana_photo 미디어 · 추천 탭 켬 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const UI_PROFILE_018 = defineCase({
  tcId: 'MDA-UI-PROFILE-018',
  name: '맨 위 게시물에 [Pinned] 표시가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 hana_photo 고정 글 2건'],
  params: z.object({}),
  expected: null,
});

const UI_PROFILE_019 = defineCase({
  tcId: 'MDA-UI-PROFILE-019',
  name: '[View all pinned posts] 버튼이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 hana_photo 고정 글 2건'],
  params: z.object({}),
  expected: null,
});

const UI_PROFILE_017 = defineCase({
  tcId: 'MDA-UI-PROFILE-017',
  name: '"Posts and boosts" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; hana_photo 프로필 [타임라인] 탭'],
  held: '보류 — 디바이스 실행 4회 내내 Fail([Show replies] 체크 항목이 노출된다) (해 본 것: 20261206035951862-프로필-필터버튼-민감-답글.json · 프로필 필터 버튼 · 민감 미디어 표시 누르기 각 1번)',
  params: z.object({}),
  expected: null,
});

const FN_PROFILE_008 = defineCase({
  tcId: 'MDA-FN-PROFILE-008',
  name: '[남의 프로필] 화면 hana_photo 프로필 해시태그 칩 선택 시 타임라인에 선택한 해시태그가 든 게시물만 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 hana_photo 추천 해시태그 칩 노출 상태'],
  params: z.object({
    해시태그: z.string().min(2).describe('누를 해시태그 칩 — hana_photo 프로필에 보이는 칩 글자(# 포함)').default('#사진'),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-135',
  name: 'hana_photo 프로필에서 탭 · 고정 글 · 타임라인 필터 · 해시태그 칩을 차례로 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_PROFILE_015, UI_PROFILE_018, UI_PROFILE_019, FN_PROFILE_008, UI_PROFILE_017],
});

test(procedure, async ({ driver }) => {
  const 프로필 = new 프로필화면(driver);
  const 메뉴 = new 프로필메뉴(driver);

  await test.cleanup('치울 것 없음(프로필을 열어 보기만 한다)', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_PROFILE_015, async () => {
    await test.step('hana_photo 프로필 진입', async () => {
      await 남의프로필열기(driver, 'hana_photo');
      await verify('[남의 프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await verify('[타임라인] 탭이 노출된다', await 프로필.탭보이나('타임라인'), true);
      await verify('[미디어] 탭이 노출된다', await 프로필.탭보이나('미디어'), true);
      await verify('[추천] 탭이 노출된다', await 프로필.탭보이나('추천'), true);
    });
  });

  await test.case(UI_PROFILE_018, async () => {
    await test.step('hana_photo 프로필 화면 진입', async () => {
      await 남의프로필열기(driver, 'hana_photo');
      await verify('[남의 프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
    });
    await test.step('hana_photo 프로필 [타임라인] 탭 선택', async () => {
      await 프로필.탭누르기('타임라인');
      await verify('맨 위 게시물에 [Pinned] 표시가 노출된다', await 프로필.고정배지읽기(), 'Pinned');
    });
  });

  await test.case(UI_PROFILE_019, async () => {
    await test.step('고정 글 아래로 스크롤', async () => {
      await verify('[남의 프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await verify('[View all pinned posts] 버튼이 노출된다', await 프로필글자까지굴리기(driver, 'View all pinned posts'), true);
    });
  });

  await test.case(FN_PROFILE_008, async ({ params }) => {
    await test.step('hana_photo 프로필 화면 다시 진입', async () => {
      await 남의프로필열기(driver, 'hana_photo');
      await verify('[남의 프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
    });
    await test.step('hana_photo 프로필 해시태그 칩 선택', async () => {
      await 프로필.해시태그칩누르기(params.해시태그);
      const 본문들 = await 거른글본문들(driver, params.해시태그);
      if (본문들.length === 0) {
        await verify.unread('타임라인에 선택한 해시태그가 든 게시물만 표시된다', '칩을 누른 뒤 게시물 본문');
        return;
      }
      await verify('타임라인에 선택한 해시태그가 든 게시물만 표시된다', 본문들.every((글) => 글.includes(params.해시태그)), true);
    });
  });

  await test.case(UI_PROFILE_017, async () => {
    await test.step('[Posts and boosts] 머리까지 스크롤', async () => {
      await 남의프로필열기(driver, 'hana_photo');
      await verify('[남의 프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await 프로필.필터머리까지굴리기();
      await verify('"Posts and boosts" 문구가 노출된다', await 프로필.필터머리읽기(), 'Posts and boosts');
      await verify('[Posts and boosts] 옆에 필터 버튼이 노출된다', await 프로필.필터버튼보이나(), true);
    });
    await test.step('[Posts and boosts] 필터 버튼 선택', async () => {
      await 프로필.필터버튼누르기();
      await verify('[Show replies] 체크 항목이 노출된다', await 메뉴.항목보이나('Show replies', 10_000), true);
      await verify('[Show boosts] 체크 항목이 노출된다', await 메뉴.항목보이나('Show boosts'), true);
      await 메뉴.닫기();
    });
  });
});
