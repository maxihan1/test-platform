import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 프로필편집열기 } from './helpers/profile.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 서버프로필항목 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 프로필편집화면 } from './pages/profile-edit.page.js';
import { 프로필항목화면 } from './pages/profile-fields.page.js';

const FN_PROFEDIT_023 = defineCase({
  tcId: 'MDA-FN-PROFEDIT-023',
  name: '[프로필 항목 편집] 화면 라벨 입력칸에만 "QA 라벨" 입력 시 [저장] 버튼이 활성화된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [Add field] 편집 창'],
  techniques: ['결정 테이블'],
  params: z.object({
    loginId: z.string().describe('프로필 고쳐도 되는 계정 아이디').optional().meta({ secret: true, account: '프로필 고쳐도 되는 계정' }),
    loginPassword: z.string().describe('프로필 고쳐도 되는 계정 비밀번호').optional().meta({ secret: true, account: '프로필 고쳐도 되는 계정' }),
    라벨: z.string().min(1).max(255).describe('넣을 라벨 — 255자까지').default('QA 라벨'),
  }),
  expected: null,
});

const FN_PROFEDIT_024 = defineCase({
  tcId: 'MDA-FN-PROFEDIT-024',
  name: '[프로필 항목 편집] 화면 내용 입력칸에만 "qa.example" 입력 시 [저장] 버튼이 활성화된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [Add field] 편집 창'],
  techniques: ['결정 테이블'],
  params: z.object({ 내용: z.string().min(1).max(255).describe('넣을 내용 — 255자까지').default('qa.example') }),
  expected: null,
});

const FN_PROFEDIT_025 = defineCase({
  tcId: 'MDA-FN-PROFEDIT-025',
  name: '[프로필 항목 편집] 화면 라벨 · 내용 입력칸 모두 비움 시 [저장] 버튼이 비활성화된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [Add field] 편집 창'],
  techniques: ['결정 테이블'],
  params: z.object({}),
  expected: null,
});

const FN_PROFEDIT_018 = defineCase({
  tcId: 'MDA-FN-PROFEDIT-018',
  name: '[Add field] 편집 창 라벨 입력칸에 256자 입력 후 [저장] 선택 시 256자 라벨 프로필 항목이 저장되지 않는다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [Add field] 편집 창'],
  techniques: ['경계값 분석'],
  params: null,
  expected: null,
});

const FN_PROFEDIT_017 = defineCase({
  tcId: 'MDA-FN-PROFEDIT-017',
  name: '[Add field] 편집 창 라벨 입력칸에 255자 입력 후 [저장] 선택 시 255자 라벨 프로필 항목이 저장되어 표시된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [Add field] 편집 창'],
  techniques: ['경계값 분석'],
  params: null,
  expected: null,
});

const FN_PROFEDIT_016 = defineCase({
  tcId: 'MDA-FN-PROFEDIT-016',
  name: '[Add field] 편집 창 내용 입력칸에 256자 입력 후 [저장] 선택 시 "QA값256" 프로필 항목이 표시된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [Add field] 편집 창'],
  techniques: ['경계값 분석'],
  params: null,
  expected: null,
});

const FN_PROFEDIT_015 = defineCase({
  tcId: 'MDA-FN-PROFEDIT-015',
  name: '[Add field] 편집 창 내용 입력칸에 255자 입력 후 [저장] 선택 시 255자 내용 프로필 항목이 저장되어 표시된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [Add field] 편집 창'],
  techniques: ['경계값 분석'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-146',
  name: '프로필 항목 편집 창을 열어 라벨 · 내용 입력 조건과 글자 한도를 본다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  cases: [FN_PROFEDIT_023, FN_PROFEDIT_024, FN_PROFEDIT_025, FN_PROFEDIT_018, FN_PROFEDIT_017, FN_PROFEDIT_015, FN_PROFEDIT_016],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 편집 = new 프로필편집화면(driver);
  const 항목 = new 프로필항목화면(driver);

  const 라벨255 = 'Q'.repeat(255);
  const 라벨256 = 'Q'.repeat(256);
  const 남길라벨 = (글: string): boolean => !(글.startsWith('QQQQ') || 글.startsWith('QA값25') || 글 === 'QA백자' || 글.startsWith('QA채움'));

  const 시험항목지우기 = async (): Promise<void> => {
    await 프로필편집열기(driver);
    await 편집.항목줄누르기();
    await 항목.떴나();
    await 항목.항목보이나('QA', 5_000);
    for (const 라벨 of await 항목.항목라벨들()) {
      if (!남길라벨(라벨)) await 항목.항목지우기(라벨);
    }
  };

  await test.cleanup('저장된 255자 · 256자 시험 항목과 MDA-TP-142 가 남긴 "QA백자" · "QA채움" 항목 삭제', async () => {
    await 홈에들어가기(driver);
    await 시험항목지우기();
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  const 추가창열기 = async (): Promise<void> => {
    await 프로필편집열기(driver);
    await 편집.항목줄누르기();
    await 항목.추가누르기();
  };

  await test.case(FN_PROFEDIT_023, async ({ params }) => {
    await test.step('라벨 입력칸에만 "QA 라벨" 입력', async () => {
      await 추가창열기();
      await verify('[Add field] 편집 창이 노출된다', await 항목.창떴나(), true, { blocker: true });
      await 항목.창칸넣기('라벨', params.라벨);
      await verify('[저장] 버튼이 활성화된다', await 항목.창저장켜졌나(), true);
    });
  });

  await test.case(FN_PROFEDIT_024, async ({ params }) => {
    await test.step('내용 입력칸에만 "qa.example" 입력', async () => {
      await 추가창열기();
      await verify('[Add field] 편집 창이 노출된다', await 항목.창떴나(), true, { blocker: true });
      await 항목.창칸넣기('내용', params.내용);
      await verify('[저장] 버튼이 활성화된다', await 항목.창저장켜졌나(), true);
    });
  });

  await test.case(FN_PROFEDIT_025, async () => {
    await test.step('라벨 · 내용 입력칸 모두 비움', async () => {
      await 추가창열기();
      await verify('[Add field] 편집 창이 노출된다', await 항목.창떴나(), true, { blocker: true });
      await 항목.창칸비우기('라벨');
      await 항목.창칸비우기('내용');
      await verify('[저장] 버튼이 비활성화된다', await 항목.창저장켜졌나(), false);
    });
  });

  await test.case(FN_PROFEDIT_018, async () => {
    await test.step('라벨 입력칸에 256자 입력 후 [저장] 선택', async () => {
      await 추가창열기();
      await verify('[Add field] 편집 창이 노출된다', await 항목.창떴나(), true, { blocker: true });
      await 항목.창칸넣기('라벨', 라벨256);
      await 항목.창칸넣기('내용', 'QA 256 라벨');
      await 항목.창저장누르기();
      await verify('256자 라벨 프로필 항목이 저장되지 않는다', await 항목.항목보이나(라벨256, 5_000), false);
      if (await 항목.창떴나(1_000)) await 항목.창뒤로누르기();
      for (const 라벨 of await 항목.항목라벨들()) if (라벨.startsWith('QQQQ')) await 항목.항목지우기(라벨);
    });
  });

  await test.case(FN_PROFEDIT_017, async () => {
    await test.step('라벨 입력칸에 255자 입력 후 [저장] 선택', async () => {
      await 추가창열기();
      await verify('[Add field] 편집 창이 노출된다', await 항목.창떴나(), true, { blocker: true });
      await 항목.창칸넣기('라벨', 라벨255);
      await 항목.창칸넣기('내용', 'QA 255 라벨');
      await 항목.떴나(1_000);
      await 항목.창저장누르기();
      await verify('255자 라벨 프로필 항목이 저장되어 표시된다', await 항목.항목수(라벨255), 1);
      if (await 항목.창떴나(1_000)) await 항목.창뒤로누르기();
    });
  });

  await test.case(FN_PROFEDIT_015, async () => {
    await test.step('내용 입력칸에 255자 입력 후 [저장] 선택', async () => {
      await 추가창열기();
      await verify('[Add field] 편집 창이 노출된다', await 항목.창떴나(), true, { blocker: true });
      await 항목.창칸넣기('라벨', 'QA값255');
      await 항목.창칸넣기('내용', 'q'.repeat(255));
      await 항목.창저장누르기();
      await verify('255자 내용 프로필 항목이 저장되어 표시된다', await 항목.항목보이나('QA값255', 15_000), true);
      if (await 항목.창떴나(1_000)) await 항목.창뒤로누르기();
    });
  });

  await test.case(FN_PROFEDIT_016, async () => {
    await test.step('내용 입력칸에 256자 입력 후 [저장] 선택', async () => {
      await 시험항목지우기();
      await 추가창열기();
      await verify('[Add field] 편집 창이 노출된다', await 항목.창떴나(), true, { blocker: true });
      await 항목.창칸넣기('라벨', 'QA값256');
      await 항목.창칸넣기('내용', `${'q'.repeat(255)}z`);
      await 항목.창저장누르기();
      await verify('"QA값256" 프로필 항목이 표시된다', await 항목.항목보이나('QA값256', 15_000), true);
      await verify('256자 내용 중 앞 255자만 저장된다', (await 서버프로필항목(회원)).find((하나) => 하나.name === 'QA값256')?.value ?? '', 'q'.repeat(255));
      if (await 항목.창떴나(1_000)) await 항목.창뒤로누르기();
    });
  });
});
