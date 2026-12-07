import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 될때까지, 뒤로보냈다오기, 폰상태에서, 보이나 } from '@platform/kit/parts';
import { z } from 'zod';

import { 창닫고탭화면으로, 프로필편집열기, 자기소개되돌리기, 확인창떴나 } from './helpers/profile.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 자기소개편집화면 } from './pages/bio-edit.page.js';
import { 표시이름편집화면 } from './pages/display-name-edit.page.js';
import { 홈화면 } from './pages/home.page.js';
import { 프로필편집화면 } from './pages/profile-edit.page.js';
import { 프로필화면 } from './pages/profile.page.js';

const FN_PROFEDIT_037 = defineCase({
  tcId: 'MDA-FN-PROFEDIT-037',
  name: '[자기소개 편집] 화면 자기소개 입력칸 끝에 "!" 입력 시 [저장] 버튼이 활성화된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [자기소개] 편집 화면'],
  params: z.object({
    loginId: z.string().describe('프로필 고쳐도 되는 계정 아이디').optional().meta({ secret: true, account: '프로필 고쳐도 되는 계정' }),
    loginPassword: z.string().describe('프로필 고쳐도 되는 계정 비밀번호').optional().meta({ secret: true, account: '프로필 고쳐도 되는 계정' }),
  }),
  expected: null,
});

const FN_PROFEDIT_008 = defineCase({
  tcId: 'MDA-FN-PROFEDIT-008',
  name: '[자기소개 편집] 화면 자기소개 입력칸에 500자 입력 후 [저장] 선택 시 내 프로필 자기소개가 500자로 표시된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [자기소개] 편집 화면'],
  techniques: ['경계값 분석'],
  params: z.object({ 소개: z.string().length(500).describe('저장할 자기소개 — 500자 · 줄바꿈 · 링크 · 해시태그 없음').default('소'.repeat(500)) }),
  expected: null,
});

const FN_PROFEDIT_009 = defineCase({
  tcId: 'MDA-FN-PROFEDIT-009',
  name: '[자기소개 편집] 화면 자기소개 입력칸에 501자 입력 시 자기소개 입력칸에 501자가 모두 입력된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [자기소개] 편집 화면', '프로필 고쳐도 되는 계정 로그인 상태; [자기소개] 편집 화면; 자기소개 입력칸 501자 입력 상태'],
  techniques: ['경계값 분석'],
  params: z.object({ 소개: z.string().length(501).describe('넣을 자기소개 — 501자 · 줄바꿈 없음').default('개'.repeat(501)) }),
  expected: null,
});

const FN_PROFEDIT_036 = defineCase({
  tcId: 'MDA-FN-PROFEDIT-036',
  name: '[자기소개 편집] 화면 자기소개 변경 후 통신 끊긴 상태에서 [저장] 선택 시 오류 토스트가 노출된다',
  platforms: ['android'],
  precondition: [
    '프로필 고쳐도 되는 계정 로그인 상태; [자기소개] 편집 화면; 통신 끊김 상태',
    '프로필 고쳐도 되는 계정 로그인 상태; [Display name] 편집 화면; 통신 끊김 상태',
  ],
  techniques: ['동등 분할'],
  params: z.object({
    소개: z.string().min(1).max(500).describe('넣을 자기소개 — 500자까지 · 지금 자기소개와 다른 글').default('QA 소개 끊김'),
    이름: z.string().min(1).max(30).describe('넣을 표시 이름 — 30자까지 · 지금 이름과 다른 글').default('QA 이름 끊김'),
  }),
  expected: null,
});

const FN_PROFEDIT_011 = defineCase({
  tcId: 'MDA-FN-PROFEDIT-011',
  name: '[자기소개 편집] 화면 자기소개 입력칸에 "QA 소개 수정" 입력 후 뒤로 가기 시 입력한 "QA 소개 수정"이 말없이 사라지지 않는다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [자기소개] 편집 화면'],
  techniques: ['오류 추정'],
  params: z.object({ 소개: z.string().min(1).max(500).describe('넣을 자기소개 — 500자까지 · 지금 자기소개와 다른 글').default('QA 소개 수정') }),
  expected: null,
});

const FN_PROFEDIT_012 = defineCase({
  tcId: 'MDA-FN-PROFEDIT-012',
  name: '[자기소개 편집] 화면 자기소개 입력칸에 "QA 소개 내림" 입력 후 앱을 5초 내렸다 올리기 시 자기소개 입력칸에 "QA 소개 내림"이 남아 있다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [자기소개] 편집 화면'],
  techniques: ['오류 추정'],
  params: z.object({ 소개: z.string().min(1).max(500).describe('넣을 자기소개 — 500자까지').default('QA 소개 내림') }),
  expected: null,
});

const FN_PROFEDIT_010 = defineCase({
  tcId: 'MDA-FN-PROFEDIT-010',
  name: '[자기소개 편집] 화면 자기소개 "QA 소개 두번" 입력 후 [저장] 버튼 빠르게 두 번 선택 시 내 프로필 자기소개가 "QA 소개 두번" 하나로 표시된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [자기소개] 편집 화면'],
  techniques: ['오류 추정'],
  params: z.object({ 소개: z.string().min(1).max(500).describe('저장할 자기소개 — 500자까지 · 지금 자기소개와 다른 글').default('QA 소개 두번') }),
  expected: null,
});

const UI_PROFEDIT_011 = defineCase({
  tcId: 'MDA-UI-PROFEDIT-011',
  name: '"저장 중…" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [자기소개] 편집 화면'],
  held: '보류 — 잠깐 떴다 사라지는 진행 창이라 화면을 찍기 전에 사라진다 (해 본 것: 20261205111412517-게시보호막.json · 게시 뒤 진행 창 찍기 1번)',
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-145',
  name: '자기소개를 고쳐 저장하며 글자 한도와 저장 실패를 보고 입력 중 뒤로 가거나 앱을 내렸다 올린다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  cases: [FN_PROFEDIT_037, FN_PROFEDIT_008, FN_PROFEDIT_009, FN_PROFEDIT_036, FN_PROFEDIT_011, FN_PROFEDIT_012, FN_PROFEDIT_010, UI_PROFEDIT_011],
});

test(procedure, async ({ driver }) => {
  const 편집 = new 프로필편집화면(driver);
  const 소개화면 = new 자기소개편집화면(driver);
  const 되돌릴소개: string[] = [];
  const 칸값 = (글: string): string => (글 === '자기소개' ? '' : 글);

  await test.cleanup('저장한 자기소개 되돌리기', async () => {
    for (const 원래 of 되돌릴소개.splice(0).reverse()) await 자기소개되돌리기(driver, 원래);
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  const 소개편집열기 = async (): Promise<void> => {
    await 프로필편집열기(driver);
    await 편집.자기소개줄누르기();
  };

  const 내프로필소개 = async (기대: (글: string) => boolean): Promise<string> => {
    await 편집.떴나(20_000);
    await 창닫고탭화면으로(driver);
    const 프로필 = new 프로필화면(driver);
    await 프로필.내프로필열기();
    let 읽음 = '';
    await 될때까지(
      driver,
      async () => {
        읽음 = await 프로필.자기소개읽기();
        if (기대(읽음)) return true;
        await 프로필.당겨새로고침();
        return false;
      },
      20_000,
    );
    return 읽음;
  };

  await test.case(FN_PROFEDIT_037, async () => {
    await test.step('자기소개 입력칸 끝에 "!" 입력', async () => {
      await 소개편집열기();
      await verify('[자기소개 편집] 화면이 노출된다', await 소개화면.떴나(), true, { blocker: true });
      await 소개화면.소개넣기(`${칸값(await 소개화면.소개읽기())}!`);
      await verify('[저장] 버튼이 활성화된다', await 소개화면.저장켜졌나(), true);
    });
  });

  await test.case(FN_PROFEDIT_008, async ({ params }) => {
    await test.step('자기소개 입력칸에 500자 입력 후 [저장] 선택', async () => {
      await 소개편집열기();
      await verify('[자기소개 편집] 화면이 노출된다', await 소개화면.떴나(), true, { blocker: true });
      되돌릴소개.push(칸값(await 소개화면.소개읽기()));
      await 소개화면.소개넣기(params.소개);
      await 소개화면.저장누르기();
      const 읽음 = await 내프로필소개((글) => [...글].length === 500);
      await verify('내 프로필 자기소개가 500자로 표시된다', [...읽음].length, 500);
    });
  });

  await test.case(FN_PROFEDIT_009, async ({ params }) => {
    await test.step('자기소개 입력칸에 501자 입력', async () => {
      await 소개편집열기();
      await verify('[자기소개 편집] 화면이 노출된다', await 소개화면.떴나(), true, { blocker: true });
      되돌릴소개.push(칸값(await 소개화면.소개읽기()));
      await 소개화면.소개넣기(params.소개);
      await verify('자기소개 입력칸에 501자가 모두 입력된다', [...(await 소개화면.소개읽기())].length, 501);
    });
    await test.step('501자 자기소개로 [저장] 선택', async () => {
      await 소개화면.저장누르기();
      await verify('오류 토스트가 노출된다', (await new 홈화면(driver).토스트읽기(15_000)) !== '', true);
    });
  });

  await test.case(FN_PROFEDIT_036, async ({ params }) => {
    await test.step('자기소개 변경 후 통신 끊긴 상태에서 [저장] 선택', async () => {
      await 소개편집열기();
      await verify('[자기소개 편집] 화면이 노출된다', await 소개화면.떴나(), true, { blocker: true });
      되돌릴소개.push(칸값(await 소개화면.소개읽기()));
      const 토스트 = await 폰상태에서(driver, { 네트워크: '끊김' }, async () => {
        await 소개화면.소개넣기(params.소개);
        await 소개화면.저장누르기();
        return new 홈화면(driver).토스트읽기(20_000);
      });
      await verify('자기소개 저장 오류 토스트가 노출된다', 토스트 !== '', true);
    });
    await test.step('표시 이름 변경 후 통신 끊긴 상태에서 [저장] 선택', async () => {
      await 프로필편집열기(driver);
      await 편집.표시이름줄누르기();
      const 이름화면 = new 표시이름편집화면(driver);
      const 토스트 = await 폰상태에서(driver, { 네트워크: '끊김' }, async () => {
        await 이름화면.이름넣기(params.이름);
        await 이름화면.저장누르기();
        return new 홈화면(driver).토스트읽기(20_000);
      });
      await verify('표시 이름 저장 오류 토스트가 노출된다', 토스트 !== '', true);
    });
  });

  await test.case(FN_PROFEDIT_011, async ({ params }) => {
    await test.step('자기소개 입력칸에 "QA 소개 수정" 입력 후 뒤로 가기', async () => {
      await 소개편집열기();
      await verify('[자기소개 편집] 화면이 노출된다', await 소개화면.떴나(), true, { blocker: true });
      await 소개화면.소개넣기(params.소개);
      await driver.back();
      if (!(await 확인창떴나(driver, 2_000)) && (await 소개화면.떴나(2_000))) await driver.back();
      const 물음 = await 확인창떴나(driver, 3_000);
      const 남음 = !물음 && (await 소개화면.떴나(2_000)) && (await 소개화면.소개읽기()) === params.소개;
      const 편집에남음 = !물음 && !남음 && (await 편집.떴나(3_000)) && (await 편집.자기소개줄제목읽기()) === params.소개;
      await verify('입력한 "QA 소개 수정"이 말없이 사라지지 않는다', 물음 || 남음 || 편집에남음, true);
    });
  });

  await test.case(FN_PROFEDIT_012, async ({ params }) => {
    await test.step('자기소개 입력칸에 "QA 소개 내림" 입력 후 앱을 5초 내렸다 올리기', async () => {
      await 소개편집열기();
      await verify('[자기소개 편집] 화면이 노출된다', await 소개화면.떴나(), true, { blocker: true });
      await 소개화면.소개넣기(params.소개);
      await 뒤로보냈다오기(driver, 5);
      await 소개화면.떴나();
      await verify('자기소개 입력칸에 "QA 소개 내림"이 남아 있다', await 소개화면.소개읽기(), params.소개);
    });
  });

  await test.case(FN_PROFEDIT_010, async ({ params }) => {
    await test.step('자기소개 "QA 소개 두번" 입력 후 [저장] 버튼 빠르게 두 번 선택', async () => {
      await 소개편집열기();
      await verify('[자기소개 편집] 화면이 노출된다', await 소개화면.떴나(), true, { blocker: true });
      되돌릴소개.push(칸값(await 소개화면.소개읽기()));
      await 소개화면.소개넣기(params.소개);
      await 소개화면.저장두번누르기();
      const 읽음 = await 내프로필소개((글) => 글 === params.소개);
      await verify('내 프로필 자기소개가 "QA 소개 두번" 하나로 표시된다', 읽음, params.소개);
    });
  });

  await test.case(UI_PROFEDIT_011, async () => {
    await test.step('자기소개 변경 후 [저장] 버튼 선택', async () => {
      await verify('앱 화면이 노출된다', await 보이나(driver, 'id=android:id/content'), true, { blocker: true });
      await verify('"저장 중…" 문구가 노출된다', false, true);
    });
  });
});
