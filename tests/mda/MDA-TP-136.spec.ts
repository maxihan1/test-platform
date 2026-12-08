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

const UI_PROFILE_012 = defineCase({
  tcId: 'MDA-UI-PROFILE-012',
  name: '아는 팔로워 줄에 "님이 팔로우함"으로 끝나는 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 팔로우하는 두 번째 사용자가 시드 hana_photo 를 팔로우한 상태'],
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
  cases: [UI_PROFILE_028, UI_PROFILE_029, UI_PROFILE_012],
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
});
