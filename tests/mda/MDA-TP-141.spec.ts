import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 프로필편집열기 } from './helpers/profile.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 프로필편집화면 } from './pages/profile-edit.page.js';
import { 프로필탭설정화면 } from './pages/profile-tabs.page.js';

const UI_PROFEDIT_004 = defineCase({
  tcId: 'MDA-UI-PROFEDIT-004',
  name: '자기소개 줄이 [Add bio]로 표시된다',
  platforms: ['android'],
  precondition: ['가입 직후 계정 로그인 상태; 자기소개 없음'],
  params: z.object({
    loginId: z.string().describe('가입 직후 계정 아이디').optional().meta({ secret: true, account: '가입 직후 계정' }),
    loginPassword: z.string().describe('가입 직후 계정 비밀번호').optional().meta({ secret: true, account: '가입 직후 계정' }),
  }),
  expected: null,
});

const UI_PROFILE_016 = defineCase({
  tcId: 'MDA-UI-PROFILE-016',
  name: '[‘Media’ tab] 스위치가 켜진 상태로 표시된다',
  platforms: ['android'],
  precondition: ['가입 직후 계정 로그인 상태; [프로필 편집] 화면'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-141',
  name: '가입 직후 계정으로 프로필 편집을 열어 빈 자기소개와 탭 설정 기본값을 본다',
  platforms: ['android'],
  precondition: ['가입 직후 계정 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  cases: [UI_PROFEDIT_004, UI_PROFILE_016],
});

test(procedure, async ({ driver }) => {
  const 편집 = new 프로필편집화면(driver);
  const 탭설정 = new 프로필탭설정화면(driver);

  await test.cleanup('치울 것 없음(프로필 편집 화면을 열어 보기만 한다)', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_PROFEDIT_004, async () => {
    await test.step('내 프로필 [프로필 편집] 버튼 선택', async () => {
      await 프로필편집열기(driver);
      await verify('[프로필 편집] 화면이 노출된다', await 편집.떴나(), true, { blocker: true });
      await verify('자기소개 줄이 [Add bio]로 표시된다', await 편집.자기소개줄제목읽기(), 'Add bio');
    });
  });

  await test.case(UI_PROFILE_016, async () => {
    await test.step('[Profile tab settings] 줄 선택', async () => {
      await 프로필편집열기(driver);
      await verify('[프로필 편집] 화면이 노출된다', await 편집.떴나(), true, { blocker: true });
      await 편집.탭설정줄누르기();
      await verify('[Profile tab settings] 화면이 노출된다', await 탭설정.떴나(), true, { blocker: true });
      await verify('[‘Media’ tab] 스위치가 켜진 상태로 표시된다', await 탭설정.스위치켜졌나('Media'), true);
      await verify('[‘Featured’ tab] 스위치가 켜진 상태로 표시된다', await 탭설정.스위치켜졌나('Featured'), true);
    });
  });
});
