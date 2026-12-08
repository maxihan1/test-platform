import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 뒤로보냈다오기, 폰상태에서 } from '@platform/kit/parts';
import { z } from 'zod';

import { 프로필편집열기, 확인창떴나 } from './helpers/profile.helper.js';
import { 끊김안내떴나 } from './helpers/signup.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 소개해시태그화면 } from './pages/featured-hashtags.page.js';
import { 프로필편집화면 } from './pages/profile-edit.page.js';

const FN_PROFEDIT_030 = defineCase({
  tcId: 'MDA-FN-PROFEDIT-030',
  name: '[소개 해시태그] 화면 해시태그 입력칸 비움 상태에서 [추가] 선택 시 빈 해시태그가 소개 해시태그 목록에 추가되지 않는다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [Add hashtag] 창'],
  techniques: ['오류 추정'],
  params: z.object({
    loginId: z.string().describe('프로필 고쳐도 되는 계정 아이디').optional().meta({ secret: true, account: '프로필 고쳐도 되는 계정' }),
    loginPassword: z.string().describe('프로필 고쳐도 되는 계정 비밀번호').optional().meta({ secret: true, account: '프로필 고쳐도 되는 계정' }),
  }),
  expected: null,
});

const FN_PROFEDIT_031 = defineCase({
  tcId: 'MDA-FN-PROFEDIT-031',
  name: '[소개 해시태그] 화면 해시태그 입력칸에 공백 3자 입력 후 [추가] 선택 시 공백 해시태그가 소개 해시태그 목록에 추가되지 않는다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [Add hashtag] 창'],
  techniques: ['오류 추정'],
  params: z.object({}),
  expected: null,
});

const FN_PROFEDIT_034 = defineCase({
  tcId: 'MDA-FN-PROFEDIT-034',
  name: '[소개 해시태그] 화면 해시태그 입력칸에 "qa뒤로" 입력 후 뒤로 가기 시 입력한 "qa뒤로"가 말없이 사라지지 않는다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [Add hashtag] 창'],
  techniques: ['오류 추정'],
  params: z.object({
    태그: z.string().min(1).describe('넣을 해시태그 — # 없이 글자만').default('qa뒤로'),
  }),
  expected: null,
});

const FN_PROFEDIT_035 = defineCase({
  tcId: 'MDA-FN-PROFEDIT-035',
  name: '[소개 해시태그] 화면 해시태그 입력칸에 "qa내림" 입력 후 앱을 5초 내렸다 올리기 시 해시태그 입력칸에 "qa내림"이 남아 있다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [Add hashtag] 창'],
  techniques: ['오류 추정'],
  params: z.object({
    태그: z.string().min(1).describe('넣을 해시태그 — # 없이 글자만').default('qa내림'),
  }),
  expected: null,
});

const FN_PROFEDIT_032 = defineCase({
  tcId: 'MDA-FN-PROFEDIT-032',
  name: '[Add hashtag] 창 "qa두번" 입력 후 [추가] 버튼 빠르게 두 번 선택 시 "#qa두번"이 소개 해시태그 목록에 1건만 표시된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [Add hashtag] 창'],
  techniques: ['오류 추정'],
  params: null,
  expected: null,
});

const FN_PROFEDIT_033 = defineCase({
  tcId: 'MDA-FN-PROFEDIT-033',
  name: '[Add hashtag] 창 통신 끊긴 상태에서 "qa끊김" 입력 후 [추가] 선택 시 끊김 안내가 표시된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [Add hashtag] 창'],
  techniques: ['오류 추정'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-149',
  name: '소개 해시태그를 더하고 지우며 개수 한도와 빈 값 · 끊김을 겪어 본다 후반',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_PROFEDIT_030, FN_PROFEDIT_031, FN_PROFEDIT_034, FN_PROFEDIT_035, FN_PROFEDIT_032, FN_PROFEDIT_033],
});

test(procedure, async ({ driver }) => {
  const 편집 = new 프로필편집화면(driver);
  const 해시태그 = new 소개해시태그화면(driver);

  const 추가창열기 = async (): Promise<string> => {
    await 프로필편집열기(driver);
    const 줄 = await 편집.해시태그줄제목읽기();
    await 편집.해시태그줄누르기();
    await 해시태그.추가누르기();
    return 줄;
  };

  await test.cleanup('추가한 "#qa두번" · "#qa끊김" 소개 해시태그 삭제', async () => {
    await 홈에들어가기(driver);
    await 프로필편집열기(driver);
    await 편집.해시태그줄누르기();
    await 해시태그.떴나();
    for (const 태그 of await 해시태그.전체태그들()) {
      if (태그 === '#qa두번' || 태그 === '#qa끊김') await 해시태그.해시태그지우기(태그);
    }
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_PROFEDIT_030, async () => {
    await test.step('해시태그 입력칸 비움 상태에서 [추가] 선택', async () => {
      const 이전줄 = await 추가창열기();
      await verify('[소개 해시태그] 화면이 노출된다', await 해시태그.창떴나(), true, { blocker: true });
      await verify('[Featured hashtags] 줄 제목이 노출된다', 이전줄.startsWith('Featured hashtags'), true, { blocker: true });
      await 해시태그.창칸비우기();
      await 해시태그.창추가누르기();
      await 프로필편집열기(driver);
      await verify('빈 해시태그가 소개 해시태그 목록에 추가되지 않는다', await 편집.해시태그줄제목읽기(), 이전줄);
    });
  });

  await test.case(FN_PROFEDIT_031, async () => {
    await test.step('해시태그 입력칸에 공백 3자 입력 후 [추가] 선택', async () => {
      const 이전줄 = await 추가창열기();
      await verify('[소개 해시태그] 화면이 노출된다', await 해시태그.창떴나(), true, { blocker: true });
      await verify('[Featured hashtags] 줄 제목이 노출된다', 이전줄.startsWith('Featured hashtags'), true, { blocker: true });
      await 해시태그.창칸넣기('   ');
      await 해시태그.창추가누르기();
      await 프로필편집열기(driver);
      await verify('공백 해시태그가 소개 해시태그 목록에 추가되지 않는다', await 편집.해시태그줄제목읽기(), 이전줄);
    });
  });

  await test.case(FN_PROFEDIT_034, async ({ params }) => {
    await test.step('해시태그 입력칸에 "qa뒤로" 입력 후 뒤로 가기', async () => {
      await 추가창열기();
      await verify('[소개 해시태그] 화면이 노출된다', await 해시태그.창떴나(), true, { blocker: true });
      await 해시태그.창칸넣기(params.태그);
      await driver.back();
      const 물음 = await 확인창떴나(driver, 5_000);
      const 남음 = 물음 || ((await 해시태그.창떴나(3_000)) && (await 해시태그.창칸읽기()) === params.태그);
      await verify('입력한 "qa뒤로"가 말없이 사라지지 않는다', 남음, true);
    });
  });

  await test.case(FN_PROFEDIT_035, async ({ params }) => {
    await test.step('해시태그 입력칸에 "qa내림" 입력 후 앱을 5초 내렸다 올리기', async () => {
      await 추가창열기();
      await verify('[소개 해시태그] 화면이 노출된다', await 해시태그.창떴나(), true, { blocker: true });
      await 해시태그.창칸넣기(params.태그);
      await 뒤로보냈다오기(driver, 5);
      await 해시태그.창떴나(10_000);
      await verify('해시태그 입력칸에 "qa내림"이 남아 있다', await 해시태그.창칸읽기(), params.태그);
    });
  });

  await test.case(FN_PROFEDIT_032, async () => {
    await test.step('"qa두번" 입력 후 [추가] 버튼 빠르게 두 번 선택', async () => {
      await 추가창열기();
      await verify('[Add hashtag] 창이 노출된다', await 해시태그.창떴나(), true, { blocker: true });
      await 해시태그.창칸넣기('qa두번');
      await 해시태그.창추가두번누르기();
      await 해시태그.떴나();
      await 해시태그.해시태그보이나('#qa두번', 15_000);
      await verify('"#qa두번"이 소개 해시태그 목록에 1건만 표시된다', await 해시태그.해시태그수('#qa두번'), 1);
    });
  });

  await test.case(FN_PROFEDIT_033, async () => {
    await test.step('통신 끊긴 상태에서 "qa끊김" 입력 후 [추가] 선택', async () => {
      await 추가창열기();
      await verify('[Add hashtag] 창이 노출된다', await 해시태그.창떴나(), true, { blocker: true });
      await 해시태그.창칸넣기('qa끊김');
      const 안내 = await 폰상태에서(driver, { 네트워크: '끊김' }, async () => {
        await 해시태그.창추가누르기();
        return 끊김안내떴나(driver);
      });
      await verify('끊김 안내가 표시된다', 안내, true);
      await 홈에들어가기(driver);
      await 프로필편집열기(driver);
      await 편집.해시태그줄누르기();
      await 해시태그.떴나();
      await verify('다시 연결된 뒤 "#qa끊김"이 2건 이상 표시되지 않는다', (await 해시태그.해시태그수('#qa끊김')) < 2, true);
    });
  });
});
