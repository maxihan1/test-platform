import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import type { AppDriver } from '@platform/kit/app';
import { 될때까지, 뒤로보냈다오기 } from '@platform/kit/parts';
import { z } from 'zod';

import { 창닫고탭화면으로, 프로필편집열기, 표시이름되돌리기, 확인창떴나 } from './helpers/profile.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 자기소개편집화면 } from './pages/bio-edit.page.js';
import { 표시이름편집화면 } from './pages/display-name-edit.page.js';
import { 프로필편집화면 } from './pages/profile-edit.page.js';
import { 프로필화면 } from './pages/profile.page.js';

async function 확인창없이편집화면에이전이름인가(driver: AppDriver, 이전: string): Promise<boolean> {
  if (await 확인창떴나(driver, 3_000)) return false;
  const 편집 = new 프로필편집화면(driver);
  return (await 편집.떴나(5_000)) && (await 편집.표시이름읽기()) === 이전;
}

const UI_PROFEDIT_010 = defineCase({
  tcId: 'MDA-UI-PROFEDIT-010',
  name: '상단에 [저장] 버튼이 노출된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [프로필 편집] 화면'],
  params: z.object({
    loginId: z.string().describe('프로필 고쳐도 되는 계정 아이디').optional().meta({ secret: true, account: '프로필 고쳐도 되는 계정' }),
    loginPassword: z.string().describe('프로필 고쳐도 되는 계정 비밀번호').optional().meta({ secret: true, account: '프로필 고쳐도 되는 계정' }),
  }),
  expected: null,
});

const FN_PROFEDIT_001 = defineCase({
  tcId: 'MDA-FN-PROFEDIT-001',
  name: '[표시 이름 편집] 화면 표시 이름 입력칸에 30자 입력 시 표시 이름 입력칸에 30자가 모두 입력된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [Display name] 편집 화면'],
  techniques: ['경계값 분석'],
  params: z.object({ 이름: z.string().length(30).describe('넣을 표시 이름 — 30자').default('나'.repeat(30)) }),
  expected: null,
});

const FN_PROFEDIT_002 = defineCase({
  tcId: 'MDA-FN-PROFEDIT-002',
  name: '[표시 이름 편집] 화면 표시 이름 입력칸에 31자 입력 시 표시 이름 입력칸에 30자까지만 입력된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [Display name] 편집 화면'],
  techniques: ['경계값 분석'],
  params: z.object({ 이름: z.string().length(31).describe('넣을 표시 이름 — 31자').default('가'.repeat(31)) }),
  expected: null,
});

const FN_PROFEDIT_006 = defineCase({
  tcId: 'MDA-FN-PROFEDIT-006',
  name: '[표시 이름 편집] 화면 표시 이름 입력칸 비움 시 [저장] 버튼이 비활성화된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [Display name] 편집 화면'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_PROFEDIT_007 = defineCase({
  tcId: 'MDA-FN-PROFEDIT-007',
  name: '[표시 이름 편집] 화면 표시 이름 입력칸에 공백 3자 입력 시 [저장] 버튼이 활성화된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [Display name] 편집 화면'],
  techniques: ['동등 분할'],
  params: z.object({ 공백: z.string().regex(/^ +$/).describe('넣을 공백 — 공백만 1자 이상').default('   ') }),
  expected: null,
});

const FN_PROFEDIT_004 = defineCase({
  tcId: 'MDA-FN-PROFEDIT-004',
  name: '[표시 이름 편집] 화면 표시 이름 입력칸에 "QA 이름 수정" 입력 후 뒤로 가기 시 확인 창 없이 [프로필 편집] 화면으로 이동하고 표시 이름은 이전 값 그대로다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [Display name] 편집 화면'],
  techniques: ['오류 추정'],
  params: z.object({ 이름: z.string().min(1).max(30).describe('넣을 표시 이름 — 30자까지 · 지금 이름과 다른 글').default('QA 이름 수정') }),
  expected: null,
});

const FN_PROFEDIT_005 = defineCase({
  tcId: 'MDA-FN-PROFEDIT-005',
  name: '[표시 이름 편집] 화면 표시 이름 입력칸에 "QA 이름 내림" 입력 후 앱을 5초 내렸다 올리기 시 표시 이름 입력칸에 "QA 이름 내림"이 남아 있다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [Display name] 편집 화면'],
  techniques: ['오류 추정'],
  params: z.object({ 이름: z.string().min(1).max(30).describe('넣을 표시 이름 — 30자까지').default('QA 이름 내림') }),
  expected: null,
});

const FN_PROFEDIT_003 = defineCase({
  tcId: 'MDA-FN-PROFEDIT-003',
  name: '[표시 이름 편집] 화면 표시 이름 "QA 이름 두번" 입력 후 [저장] 버튼 빠르게 두 번 선택 시 내 프로필 표시 이름이 "QA 이름 두번" 하나로 표시된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [Display name] 편집 화면'],
  techniques: ['오류 추정'],
  params: z.object({ 이름: z.string().min(1).max(30).describe('저장할 표시 이름 — 30자까지 · 지금 이름과 다른 글').default('QA 이름 두번') }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-144',
  name: '표시 이름 편집에서 글자 한도와 빈 이름을 넣어 보고 입력 중 뒤로 가거나 앱을 내렸다 올린다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  cases: [UI_PROFEDIT_010, FN_PROFEDIT_001, FN_PROFEDIT_002, FN_PROFEDIT_006, FN_PROFEDIT_007, FN_PROFEDIT_004, FN_PROFEDIT_005, FN_PROFEDIT_003],
});

test(procedure, async ({ driver }) => {
  const 편집 = new 프로필편집화면(driver);
  const 이름화면 = new 표시이름편집화면(driver);
  const 되돌릴이름: string[] = [];

  await test.cleanup('저장한 표시 이름 되돌리기', async () => {
    for (const 원래 of 되돌릴이름.splice(0).reverse()) await 표시이름되돌리기(driver, 원래);
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  const 이름편집열기 = async (): Promise<void> => {
    await 프로필편집열기(driver);
    await 편집.표시이름줄누르기();
  };

  await test.case(UI_PROFEDIT_010, async () => {
    await test.step('[Display name] 줄 선택', async () => {
      await 프로필편집열기(driver);
      await verify('[프로필 편집] 화면이 노출된다', await 편집.떴나(), true, { blocker: true });
      await 편집.표시이름줄누르기();
      await verify('표시 이름 편집 화면 상단에 [저장] 버튼이 노출된다', await 이름화면.저장보이나(), true);
    });
    await test.step('[자기소개] 줄 선택', async () => {
      await 프로필편집열기(driver);
      await 편집.자기소개줄누르기();
      await verify('자기소개 편집 화면 상단에 [저장] 버튼이 노출된다', await new 자기소개편집화면(driver).저장보이나(), true);
    });
  });

  await test.case(FN_PROFEDIT_001, async ({ params }) => {
    await test.step('표시 이름 입력칸에 30자 입력', async () => {
      await 이름편집열기();
      await verify('[표시 이름 편집] 화면이 노출된다', await 이름화면.떴나(), true, { blocker: true });
      await 이름화면.이름넣기(params.이름);
      await verify('표시 이름 입력칸에 30자가 모두 입력된다', [...(await 이름화면.이름읽기())].length, 30);
    });
  });

  await test.case(FN_PROFEDIT_002, async ({ params }) => {
    await test.step('표시 이름 입력칸에 31자 입력', async () => {
      await 이름편집열기();
      await verify('[표시 이름 편집] 화면이 노출된다', await 이름화면.떴나(), true, { blocker: true });
      await 이름화면.이름넣기(params.이름);
      await verify('표시 이름 입력칸에 30자까지만 입력된다', [...(await 이름화면.이름읽기())].length, 30);
    });
  });

  await test.case(FN_PROFEDIT_006, async () => {
    await test.step('표시 이름 입력칸 비움', async () => {
      await 이름편집열기();
      await verify('[표시 이름 편집] 화면이 노출된다', await 이름화면.떴나(), true, { blocker: true });
      await 이름화면.이름비우기();
      await verify('[저장] 버튼이 비활성화된다', await 이름화면.저장켜졌나(), false);
    });
  });

  await test.case(FN_PROFEDIT_007, async ({ params }) => {
    await test.step('표시 이름 입력칸에 공백 3자 입력', async () => {
      await 이름편집열기();
      await verify('[표시 이름 편집] 화면이 노출된다', await 이름화면.떴나(), true, { blocker: true });
      await 이름화면.이름넣기(params.공백);
      await verify('[저장] 버튼이 활성화된다', await 이름화면.저장켜졌나(), true);
    });
  });

  await test.case(FN_PROFEDIT_004, async ({ params }) => {
    await test.step('표시 이름 입력칸에 "QA 이름 수정" 입력 후 뒤로 가기', async () => {
      await 프로필편집열기(driver);
      const 이전 = await 편집.표시이름읽기();
      await 편집.표시이름줄누르기();
      await verify('[표시 이름 편집] 화면이 노출된다', await 이름화면.떴나(), true, { blocker: true });
      await 이름화면.이름넣기(params.이름);
      await driver.back();
      if (!(await 확인창떴나(driver, 2_000)) && (await 이름화면.떴나(2_000))) await driver.back();
      await verify('확인 창 없이 [프로필 편집] 화면으로 이동하고 표시 이름은 이전 값 그대로다', await 확인창없이편집화면에이전이름인가(driver, 이전), true);
    });
  });

  await test.case(FN_PROFEDIT_005, async ({ params }) => {
    await test.step('표시 이름 입력칸에 "QA 이름 내림" 입력 후 앱을 5초 내렸다 올리기', async () => {
      await 이름편집열기();
      await verify('[표시 이름 편집] 화면이 노출된다', await 이름화면.떴나(), true, { blocker: true });
      await 이름화면.이름넣기(params.이름);
      await 뒤로보냈다오기(driver, 5);
      await 이름화면.떴나();
      await verify('표시 이름 입력칸에 "QA 이름 내림"이 남아 있다', await 이름화면.이름읽기(), params.이름);
    });
  });

  await test.case(FN_PROFEDIT_003, async ({ params }) => {
    await test.step('표시 이름 "QA 이름 두번" 입력 후 [저장] 버튼 빠르게 두 번 선택', async () => {
      await 프로필편집열기(driver);
      되돌릴이름.push(await 편집.표시이름읽기());
      await 편집.표시이름줄누르기();
      await verify('[표시 이름 편집] 화면이 노출된다', await 이름화면.떴나(), true, { blocker: true });
      await 이름화면.이름넣기(params.이름);
      await 이름화면.저장두번누르기();
      await 편집.떴나(20_000);
      await 창닫고탭화면으로(driver);
      const 프로필 = new 프로필화면(driver);
      await 프로필.내프로필열기();
      let 읽음 = '';
      await 될때까지(
        driver,
        async () => {
          읽음 = await 프로필.표시이름읽기();
          if (읽음 === params.이름) return true;
          await 프로필.당겨새로고침();
          return false;
        },
        20_000,
      );
      await verify('내 프로필 표시 이름이 "QA 이름 두번" 하나로 표시된다', 읽음, params.이름);
    });
  });
});
