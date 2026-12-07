import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 남의프로필열기, 탭화면으로 } from './helpers/profile.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 팔로우목록화면 } from './pages/follow-list.page.js';
import { 프로필화면 } from './pages/profile.page.js';

const UI_PROFILE_028 = defineCase({
  tcId: 'MDA-UI-PROFILE-028',
  name: '팔로잉 목록이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const UI_PROFILE_029 = defineCase({
  tcId: 'MDA-UI-PROFILE-029',
  name: '아는 팔로워 목록이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 팔로우하는 두 번째 사용자가 시드 hana_photo 를 팔로우한 상태'],
  params: z.object({}),
  expected: null,
});

const FN_PROFILE_014 = defineCase({
  tcId: 'MDA-FN-PROFILE-014',
  name: '[팔로잉] 목록 화면 팔로잉 목록 끝까지 스크롤 시 다음 쪽 계정 줄이 목록 끝에 이어서 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 팔로잉이 한 쪽보다 많은 계정; [팔로잉] 목록 화면'],
  held: '보류 — 팔로잉이 한 페이지보다 많은 시드 계정 없음 (해 본 것: 20261205105614812-시드프로필팔로잉.json · 시드 프로필 검색 1번)',
  params: z.object({
    팔로잉많은계정: z.string().describe('팔로잉이 한 쪽보다 많은 계정 사용자명'),
  }),
  expected: null,
});

const UI_PROFILE_012 = defineCase({
  tcId: 'MDA-UI-PROFILE-012',
  name: '아는 팔로워 줄에 "님이 팔로우함"으로 끝나는 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 팔로우하는 두 번째 사용자가 시드 hana_photo 를 팔로우한 상태'],
  params: z.object({}),
  expected: null,
});

const UI_PROFILE_013 = defineCase({
  tcId: 'MDA-UI-PROFILE-013',
  name: '아는 팔로워 줄에 "그리고 그 외"와 "명이 팔로우했습니다"가 든 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 팔로우하는 계정 3명 이상이 팔로우하는 계정'],
  held: '보류 — 아는 팔로워가 3명 이상인 계정 시드 없음 (해 본 것: 20261205105614812-시드프로필팔로잉.json · 시드 프로필 검색 1번)',
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-136',
  name: '프로필 숫자와 아는 팔로워 줄을 눌러 계정 목록을 열고 끝까지 내린다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_PROFILE_028, UI_PROFILE_029, UI_PROFILE_012, FN_PROFILE_014, UI_PROFILE_013],
});

test(procedure, async ({ driver }) => {
  const 프로필 = new 프로필화면(driver);
  const 목록 = new 팔로우목록화면(driver);

  await test.cleanup('치울 것 없음(목록을 열어 보기만 한다)', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_PROFILE_028, async () => {
    await test.step('내 프로필 화면 진입', async () => {
      await 탭화면으로(driver);
      await 프로필.내프로필열기();
      await verify('[내 프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
    });
    await test.step('내 프로필 [Following] 숫자 선택', async () => {
      await 프로필.팔로잉누르기();
      await verify('팔로잉 목록이 노출된다', await 목록.떴나(), true);
      const 줄수 = (await 목록.계정이름들()).length;
      await verify('계정 줄마다 [팔로우] 버튼이 노출된다', 줄수 > 0 && (await 목록.줄버튼글들()).length === 줄수, true);
    });
    await test.step('내 프로필 [Followers] 숫자 선택', async () => {
      await 목록.뒤로가기();
      await 프로필.팔로워누르기();
      await verify('팔로워 목록이 노출된다', await 목록.떴나(), true);
    });
  });

  await test.case(UI_PROFILE_029, async () => {
    await test.step('hana_photo 프로필 화면 진입', async () => {
      await 남의프로필열기(driver, 'hana_photo');
      await verify('[남의 프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
    });
    await test.step('hana_photo 프로필 아는 팔로워 줄 선택', async () => {
      await 프로필.아는팔로워누르기();
      await verify('아는 팔로워 목록이 노출된다', await 목록.떴나(), true);
    });
  });

  await test.case(UI_PROFILE_012, async () => {
    await test.step('hana_photo 프로필 진입', async () => {
      await 남의프로필열기(driver, 'hana_photo');
      await verify('[남의 프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await verify('아는 팔로워 줄에 "님이 팔로우함"으로 끝나는 문구가 노출된다', (await 프로필.아는팔로워글읽기()).endsWith('님이 팔로우함'), true);
    });
  });

  await test.case(FN_PROFILE_014, async ({ params }) => {
    await test.step('팔로잉이 한 쪽보다 많은 계정 [팔로잉] 목록 진입', async () => {
      await 남의프로필열기(driver, params.팔로잉많은계정);
      await 프로필.팔로잉누르기();
      await verify('[팔로잉] 목록 화면이 노출된다', await 목록.떴나(), true, { blocker: true });
    });
    await test.step('팔로잉 목록 끝까지 스크롤', async () => {
      const 처음줄들 = await 목록.계정이름들();
      await verify('[팔로잉] 목록에 계정 줄이 표시된다', 처음줄들.length > 0, true, { blocker: true });
      const 본줄 = new Set(처음줄들);
      for (let 번 = 0; 번 < 15; 번 += 1) {
        await 목록.목록위로밀기();
        for (const 이름 of await 목록.계정이름들()) 본줄.add(이름);
      }
      await verify('다음 쪽 계정 줄이 목록 끝에 이어서 표시된다', 본줄.size > 40, true);
    });
  });

  await test.case(UI_PROFILE_013, async () => {
    await test.step('아는 팔로워가 3명 이상인 프로필 진입', async () => {
      await verify('[남의 프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      const 글 = await 프로필.아는팔로워글읽기();
      const 그외 = await verify('아는 팔로워 줄에 "그리고 그 외"가 든다', 글.includes('그리고 그 외'), true);
      const 명수 = await verify('아는 팔로워 줄에 "명이 팔로우했습니다"가 든다', 글.includes('명이 팔로우했습니다'), true);
      await verify('아는 팔로워 줄에 "그리고 그 외"와 "명이 팔로우했습니다"가 든 문구가 노출된다', 그외 && 명수, true);
    });
  });
});
