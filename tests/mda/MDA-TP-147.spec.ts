import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 뒤로보냈다오기, 폰상태에서 } from '@platform/kit/parts';
import { z } from 'zod';

import { 프로필편집열기, 확인창떴나 } from './helpers/profile.helper.js';
import { 끊김안내떴나 } from './helpers/signup.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 프로필편집화면 } from './pages/profile-edit.page.js';
import { 프로필항목화면 } from './pages/profile-fields.page.js';

const FN_PROFEDIT_021 = defineCase({
  tcId: 'MDA-FN-PROFEDIT-021',
  name: '[프로필 항목 편집] 화면 라벨 입력칸에 "QA 라벨 뒤로" 입력 후 뒤로 가기 시 입력한 "QA 라벨 뒤로"가 말없이 사라지지 않는다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [Add field] 편집 창'],
  techniques: ['오류 추정'],
  params: z.object({
    loginId: z.string().describe('프로필 고쳐도 되는 계정 아이디').optional().meta({ secret: true, account: '프로필 고쳐도 되는 계정' }),
    loginPassword: z.string().describe('프로필 고쳐도 되는 계정 비밀번호').optional().meta({ secret: true, account: '프로필 고쳐도 되는 계정' }),
    라벨: z.string().min(1).max(255).describe('넣을 라벨 — 255자 이하 글자').default('QA 라벨 뒤로'),
  }),
  expected: null,
});

const FN_PROFEDIT_022 = defineCase({
  tcId: 'MDA-FN-PROFEDIT-022',
  name: '[프로필 항목 편집] 화면 라벨 입력칸에 "QA 라벨 내림" 입력 후 앱을 5초 내렸다 올리기 시 라벨 입력칸에 "QA 라벨 내림"이 남아 있다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [Add field] 편집 창'],
  techniques: ['오류 추정'],
  params: z.object({
    라벨: z.string().min(1).max(255).describe('넣을 라벨 — 255자 이하 글자').default('QA 라벨 내림'),
  }),
  expected: null,
});

const UI_PROFEDIT_006 = defineCase({
  tcId: 'MDA-UI-PROFEDIT-006',
  name: '"Delete field?" 확인 팝업이 노출된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [프로필 편집] 화면; 프로필 항목 1개 이상 등록 상태'],
  held: '보류 — 디바이스 실행 내내 Fail(항목 "QA백자"를 눌렀지만 항목 편집 창이 안 떴다) (해 본 것: 20261206100547579-프로필편집-항목.json · Custom fields 밀어 Add field 살펴보기 1번 · QA백자 줄과 편집 버튼 누르기 1번 · 둘째 손잡이 끌기 2번(두 번째는 원래대로 하기))',
  params: null,
  expected: null,
});

const FN_PROFEDIT_013 = defineCase({
  tcId: 'MDA-FN-PROFEDIT-013',
  name: '[프로필 편집] 화면 [Add field]로 네 번째 프로필 항목 저장 시 [Custom fields (4)] 줄이 표시된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [프로필 편집] 화면; 프로필 항목 3개 등록 상태'],
  techniques: ['경계값 분석'],
  params: null,
  expected: null,
});

const FN_PROFEDIT_014 = defineCase({
  tcId: 'MDA-FN-PROFEDIT-014',
  name: '프로필 항목 4개 상태에서 [프로필 편집] 화면 진입 시 [Add field] 버튼이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [프로필 편집] 화면; 프로필 항목 3개 등록 상태'],
  techniques: ['경계값 분석'],
  params: null,
  expected: null,
});

const FN_PROFEDIT_026 = defineCase({
  tcId: 'MDA-FN-PROFEDIT-026',
  name: '[Custom fields] 화면 둘째 프로필 항목을 첫째 자리로 끌어 놓기 시 둘째였던 프로필 항목이 첫째 줄에 표시된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [프로필 편집] 화면; 프로필 항목 2개 이상 등록 상태'],
  held: '보류 — 디바이스 실행 내내 Fail(둘째였던 프로필 항목이 첫째 줄에 표시된다) (해 본 것: 20261206100547579-프로필편집-항목.json · Custom fields 밀어 Add field 살펴보기 1번 · QA백자 줄과 편집 버튼 누르기 1번 · 둘째 손잡이 끌기 2번(두 번째는 원래대로 하기))',
  params: null,
  expected: null,
});

const FN_PROFEDIT_019 = defineCase({
  tcId: 'MDA-FN-PROFEDIT-019',
  name: '[Add field] 편집 창 라벨 "QA 두번" 입력 후 [저장] 버튼 빠르게 두 번 선택 시 "QA 두번" 프로필 항목이 1건만 표시된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [Add field] 편집 창; 프로필 항목 3개 이하'],
  techniques: ['오류 추정'],
  params: null,
  expected: null,
});

const FN_PROFEDIT_020 = defineCase({
  tcId: 'MDA-FN-PROFEDIT-020',
  name: '[Add field] 편집 창 통신 끊긴 상태에서 라벨 "QA 끊김" 항목 [저장] 선택 시 끊김 안내가 표시된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [Add field] 편집 창; 프로필 항목 3개 이하'],
  techniques: ['오류 추정'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-147',
  name: '프로필 항목을 네 개까지 채우고 순서를 바꾼 뒤 지우기 확인을 보고 입력 중 끊김을 겪어 본다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_PROFEDIT_013, FN_PROFEDIT_014, FN_PROFEDIT_021, FN_PROFEDIT_022, FN_PROFEDIT_019, FN_PROFEDIT_020, UI_PROFEDIT_006, FN_PROFEDIT_026],
});

test(procedure, async ({ driver }) => {
  const 편집 = new 프로필편집화면(driver);
  const 항목 = new 프로필항목화면(driver);

  const 우리항목 = (글: string): boolean => 글.startsWith('QA항목') || 글 === 'QA 두번' || 글 === 'QA 끊김' || 글 === 'QA백자' || 글.startsWith('QA채움');

  const 항목화면열기 = async (): Promise<void> => {
    await 프로필편집열기(driver);
    await 편집.항목줄누르기();
    await 항목.떴나();
  };

  const 우리항목지우기 = async (): Promise<void> => {
    await 항목.항목보이나('QA', 5_000);
    for (const 라벨 of await 항목.항목라벨들()) {
      if (우리항목(라벨)) await 항목.항목지우기(라벨);
    }
  };

  const 개수맞추기 = async (개수: number): Promise<void> => {
    let 지금 = (await 항목.항목라벨들()).length;
    for (let 번째 = 1; 지금 < 개수; 번째 += 1) {
      await 항목.항목더하기(`QA항목${String(번째)}`, `qa값${String(번째)}`);
      지금 = (await 항목.항목라벨들()).length;
    }
  };

  await test.cleanup('추가한 "QA항목" · "QA 두번" · "QA 끊김" 항목과 MDA-TP-142 가 남긴 "QA백자" · "QA채움" 항목 삭제', async () => {
    await 홈에들어가기(driver);
    await 항목화면열기();
    await 우리항목지우기();
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_PROFEDIT_013, async () => {
    await test.step('프로필 항목을 3개로 맞추기', async () => {
      await 항목화면열기();
      await 우리항목지우기();
      await 개수맞추기(3);
      await verify('프로필 항목이 3개 등록되어 있다', (await 항목.항목라벨들()).length, 3, { blocker: true });
    });
    await test.step('[Add field]로 네 번째 프로필 항목 저장', async () => {
      await 항목.항목더하기('QA항목넷째', 'qa값4');
      await 항목.닫기();
      await 편집.떴나();
      await verify('[Custom fields (4)] 줄이 표시된다', await 편집.항목줄제목읽기(), 'Custom fields (4)');
    });
  });

  await test.case(FN_PROFEDIT_014, async () => {
    await test.step('프로필 항목을 4개로 맞추기', async () => {
      await 항목화면열기();
      await 개수맞추기(4);
      await verify('프로필 항목이 4개 등록되어 있다', (await 항목.항목라벨들()).length, 4, { blocker: true });
    });
    await test.step('프로필 항목 4개 상태에서 [프로필 편집] 화면 진입', async () => {
      await 항목화면열기();
      await verify('[Add field] 버튼이 노출되지 않는다', await 항목.추가버튼보이나(3_000), false);
    });
  });

  await test.case(FN_PROFEDIT_021, async ({ params }) => {
    await test.step('[Add field] 편집 창 진입', async () => {
      await 항목화면열기();
      await 우리항목지우기();
      await 항목.추가누르기();
    });
    await test.step('라벨 입력칸에 "QA 라벨 뒤로" 입력 후 뒤로 가기', async () => {
      await verify('[프로필 항목 편집] 화면이 노출된다', await 항목.창떴나(), true, { blocker: true });
      await 항목.창칸넣기('라벨', params.라벨);
      await driver.back();
      const 물음 = await 확인창떴나(driver, 5_000);
      const 남음 = 물음 || ((await 항목.창떴나(3_000)) && (await 항목.창칸읽기('라벨')) === params.라벨);
      await verify('입력한 "QA 라벨 뒤로"가 말없이 사라지지 않는다', 남음, true);
    });
  });

  await test.case(FN_PROFEDIT_022, async ({ params }) => {
    await test.step('[Add field] 편집 창 다시 진입', async () => {
      await 항목화면열기();
      await 우리항목지우기();
      await 항목.추가누르기();
    });
    await test.step('라벨 입력칸에 "QA 라벨 내림" 입력 후 앱을 5초 내렸다 올리기', async () => {
      await verify('[프로필 항목 편집] 화면이 노출된다', await 항목.창떴나(), true, { blocker: true });
      await 항목.창칸넣기('라벨', params.라벨);
      await 뒤로보냈다오기(driver, 5);
      await 항목.창떴나(10_000);
      await verify('라벨 입력칸에 "QA 라벨 내림"이 남아 있다', await 항목.창칸읽기('라벨'), params.라벨);
    });
  });

  await test.case(FN_PROFEDIT_019, async () => {
    await test.step('프로필 항목을 3개 이하로 맞추기', async () => {
      await 항목화면열기();
      await 우리항목지우기();
      await verify('프로필 항목이 3개 이하다', (await 항목.항목라벨들()).length <= 3, true, { blocker: true });
    });
    await test.step('라벨 "QA 두번" 입력 후 [저장] 버튼 빠르게 두 번 선택', async () => {
      await 항목.추가누르기();
      await 항목.창칸넣기('라벨', 'QA 두번');
      await 항목.창칸넣기('내용', 'qa두번');
      await 항목.창저장두번누르기();
      await 항목.떴나(10_000);
      await 항목.항목보이나('QA 두번', 10_000);
      await verify('"QA 두번" 프로필 항목이 1건만 표시된다', await 항목.항목수('QA 두번'), 1);
    });
  });

  await test.case(FN_PROFEDIT_020, async () => {
    await test.step('끊김 시험 전 프로필 항목을 3개 이하로 맞추기', async () => {
      await 항목화면열기();
      await 우리항목지우기();
      await verify('프로필 항목이 3개 이하다', (await 항목.항목라벨들()).length <= 3, true, { blocker: true });
    });
    await test.step('통신 끊긴 상태에서 라벨 "QA 끊김" 항목 [저장] 선택', async () => {
      await 항목.추가누르기();
      await 항목.창칸넣기('라벨', 'QA 끊김');
      await 항목.창칸넣기('내용', 'qa끊김');
      const 안내 = await 폰상태에서(driver, { 네트워크: '끊김' }, async () => {
        await 항목.창저장누르기();
        return 끊김안내떴나(driver);
      });
      await verify('끊김 안내가 표시된다', 안내, true);
      await 홈에들어가기(driver);
      await 항목화면열기();
      await verify('다시 연결된 뒤 "QA 끊김" 프로필 항목이 2건 이상 표시되지 않는다', (await 항목.항목수('QA 끊김')) < 2, true);
    });
  });

  await test.case(UI_PROFEDIT_006, async () => {
    await test.step('프로필 항목 1개 이상 등록 상태로 맞추기', async () => {
      await 항목화면열기();
      await 개수맞추기(1);
      await verify('[Custom fields] 화면에 프로필 항목이 1개 이상 있다', (await 항목.항목라벨들()).length > 0, true, { blocker: true });
    });
    await test.step('프로필 항목 [삭제] 선택', async () => {
      const 라벨들 = await 항목.항목라벨들();
      const 대상 = 라벨들.find(우리항목) ?? 'QA항목1';
      if (!라벨들.includes(대상)) await 항목.항목더하기(대상, 'qa값1');
      await 항목.항목누르기(대상);
      await 항목.창삭제누르기();
      await verify('"Delete field?" 확인 팝업이 노출된다', await 항목.삭제창떴나(), true);
      await 항목.삭제창확인누르기();
    });
  });

  await test.case(FN_PROFEDIT_026, async () => {
    await test.step('프로필 항목 2개 이상 등록 상태로 맞추기', async () => {
      await 항목화면열기();
      await 개수맞추기(2);
      await verify('프로필 항목이 2개 이상 있다', (await 항목.항목라벨들()).length >= 2, true, { blocker: true });
    });
    await test.step('둘째 프로필 항목을 첫째 자리로 끌어 놓기', async () => {
      const 둘째 = (await 항목.항목라벨들())[1] ?? '';
      await verify('둘째 줄 프로필 항목 라벨이 읽힌다', 둘째 !== '', true, { blocker: true });
      await 항목.둘째를첫째로끌기();
      await verify('둘째였던 프로필 항목이 첫째 줄에 표시된다', (await 항목.항목라벨들())[0], 둘째);
    });
  });
});
