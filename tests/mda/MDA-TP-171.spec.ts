import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 뒤로보냈다오기, 사라질때까지, 폰상태에서 } from '@platform/kit/parts';
import { z } from 'zod';

import { 앱필터지우기, 확인창있으면누르기 } from './helpers/profile.helper.js';
import { 끊김안내떴나 } from './helpers/signup.helper.js';
import { 탭줄로돌아가기, 홈으로 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 계정설정화면 } from './pages/account-settings.page.js';
import { 필터편집화면 } from './pages/filter-edit.page.js';
import { 필터목록화면 } from './pages/filters.page.js';
import { 뮤트단어화면 } from './pages/mute-word.page.js';
import { 설정화면 } from './pages/settings.page.js';

const FN_FILTER_002 = defineCase({
  tcId: 'MDA-FN-FILTER-002',
  name: '[필터 편집] 화면 [제목]에 "QA 내림" 입력 후 앱을 5초 내렸다 올리기 시 [제목] 입력칸에 "QA 내림"이 남아 있다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [필터 추가] 화면'],
  techniques: ['오류 추정'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const FN_FILTER_001 = defineCase({
  tcId: 'MDA-FN-FILTER-001',
  name: '[필터 추가] 화면 통신 끊긴 상태에서 [저장] 선택 시 끊김 안내가 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [필터 추가] 화면 제목 "QA 끊김" 입력 상태; 뮤트할 단어 1개 추가 상태'],
  techniques: ['오류 추정'],
  params: null,
  expected: null,
});

const FN_FILTER_014 = defineCase({
  tcId: 'MDA-FN-FILTER-014',
  name: '[뮤트할 단어 추가] 창 단어 입력칸에 "qa뒤로" 입력 후 뒤로 가기 시 창이 닫히고 qa뒤로 는 [뮤트된 단어] 목록에 추가되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [뮤트할 단어 추가] 창'],
  techniques: ['오류 추정'],
  params: null,
  expected: null,
});

const FN_FILTER_015 = defineCase({
  tcId: 'MDA-FN-FILTER-015',
  name: '[뮤트할 단어 추가] 창 단어 입력칸에 "qa내림" 입력 후 앱을 5초 내렸다 올리기 시 단어 입력칸에 "qa내림"이 남아 있다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [뮤트할 단어 추가] 창'],
  techniques: ['오류 추정'],
  params: null,
  expected: null,
});

const FN_FILTER_012 = defineCase({
  tcId: 'MDA-FN-FILTER-012',
  name: '[뮤트할 단어 추가] 창 단어 입력칸 비움 상태에서 추가 버튼 선택 시 빈 단어가 [뮤트된 단어]에 추가되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [뮤트할 단어 추가] 창'],
  techniques: ['오류 추정'],
  params: null,
  expected: null,
});

const FN_FILTER_013 = defineCase({
  tcId: 'MDA-FN-FILTER-013',
  name: '[뮤트할 단어 추가] 창 단어 입력칸에 공백 3자 입력 후 추가 버튼 선택 시 공백 단어 줄이 [뮤트된 단어] 목록에 추가된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [뮤트할 단어 추가] 창'],
  techniques: ['오류 추정'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-171',
  name: '필터 편집과 단어 추가 창에서 입력 중 앱을 내렸다 올리고 통신을 끊고 빈 단어를 넣어 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_FILTER_002, FN_FILTER_001, FN_FILTER_014, FN_FILTER_015, FN_FILTER_012, FN_FILTER_013],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 설정 = new 설정화면(driver);
  const 필터목록 = new 필터목록화면(driver);
  const 필터편집 = new 필터편집화면(driver);
  const 단어 = new 뮤트단어화면(driver);
  const 단어창제목 = 'android=new UiSelector().resourceId("org.joinmastodon.android:id/title").text("뮤트할 단어 추가")';

  const 필터추가열기 = async (): Promise<void> => {
    await 탭줄로돌아가기(driver);
    await 홈으로(driver);
    await 설정.홈에서열기();
    await 설정.계정줄누르기(회원.아이디);
    await new 계정설정화면(driver).항목누르기('필터');
    await 필터목록.떴나();
    await 필터목록.추가누르기();
  };

  const 단어창까지 = async (): Promise<void> => {
    await 필터추가열기();
    await 필터편집.줄누르기('뮤트된 단어');
    await 단어.떴나();
    await 단어.단어창열기();
  };

  await test.cleanup('앱에서 저장한 "QA 끊김" 필터 삭제', async () => {
    await 앱필터지우기(driver, 회원.아이디, 'QA 끊김');
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_FILTER_002, async () => {
    await test.step('[제목]에 "QA 내림" 입력 후 앱을 5초 내렸다 올리기', async () => {
      await 필터추가열기();
      await verify('[필터 편집] 화면이 노출된다', await 필터편집.제목칸보이나(), true, { blocker: true });
      await 필터편집.제목넣기('QA 내림');
      await 뒤로보냈다오기(driver, 5);
      await 필터편집.제목칸보이나(10_000);
      await verify('[제목] 입력칸에 "QA 내림"이 남아 있다', await 필터편집.제목읽기(), 'QA 내림');
      await 필터편집.제목비우기();
      await 탭줄로돌아가기(driver);
    });
  });

  await test.case(FN_FILTER_001, async () => {
    await test.step('[필터 추가] 화면에 제목 "QA 끊김"과 뮤트할 단어 1개 넣기', async () => {
      await 필터추가열기();
      await verify('[필터 편집] 화면이 노출된다', await 필터편집.제목칸보이나(), true, { blocker: true });
      await 필터편집.제목넣기('QA 끊김');
      await 필터편집.줄누르기('뮤트된 단어');
      await 단어.떴나();
      await 단어.단어창열기();
      await 단어.단어칸넣기('qa끊김');
      await 단어.창확인누르기();
      await 단어.위뒤로누르기();
      await verify('[필터 편집] 화면 [제목] 입력칸에 "QA 끊김"이 들어 있다', await 필터편집.제목읽기(), 'QA 끊김', { blocker: true });
    });
    await test.step('통신 끊긴 상태에서 [저장] 선택', async () => {
      const 안내 = await 폰상태에서(driver, { 네트워크: '끊김' }, async () => {
        await 필터편집.저장누르기();
        return 끊김안내떴나(driver);
      });
      await verify('끊김 안내가 표시된다', 안내, true);
      if (!(await 필터목록.떴나(20_000)) && (await 필터편집.제목칸보이나(1_000))) {
        await driver.back();
        await 확인창있으면누르기(driver);
      }
      await 탭줄로돌아가기(driver);
      await 필터추가열기();
      await 필터편집.위뒤로누르기();
      await verify('다시 연결된 뒤 "QA 끊김" 필터가 2건 이상 표시되지 않는다', (await 필터목록.필터수세기('QA 끊김')) < 2, true);
    });
  });

  await test.case(FN_FILTER_014, async () => {
    await test.step('단어 입력칸에 "qa뒤로" 입력 후 뒤로 가기', async () => {
      await 단어창까지();
      await verify('[뮤트할 단어 추가] 창이 노출된다', await 단어.단어창떴나(), true, { blocker: true });
      await 단어.단어칸넣기('qa뒤로');
      await driver.back();
      const 창닫힘 = await 사라질때까지(driver, 단어창제목, 5_000);
      const 추가안됨 = (await 단어.떴나(5_000)) && !(await 단어.단어보이나('qa뒤로', 3_000));
      await verify('창이 닫히고 qa뒤로 는 [뮤트된 단어] 목록에 추가되지 않는다', 창닫힘 && 추가안됨, true);
    });
  });

  await test.case(FN_FILTER_015, async () => {
    await test.step('단어 입력칸에 "qa내림" 입력 후 앱을 5초 내렸다 올리기', async () => {
      await 단어창까지();
      await verify('[뮤트할 단어 추가] 창이 노출된다', await 단어.단어창떴나(), true, { blocker: true });
      await 단어.단어칸넣기('qa내림');
      await 뒤로보냈다오기(driver, 5);
      await 단어.단어창떴나('뮤트할 단어 추가', 10_000);
      await verify('단어 입력칸에 "qa내림"이 남아 있다', await 단어.단어칸읽기(), 'qa내림');
    });
  });

  await test.case(FN_FILTER_012, async () => {
    await test.step('단어 입력칸 비움 상태에서 추가 버튼 선택', async () => {
      await 단어창까지();
      await verify('[뮤트할 단어 추가] 창이 노출된다', await 단어.단어창떴나(), true, { blocker: true });
      if (await 단어.창확인켜졌나()) await 단어.창확인누르기();
      if (await 단어.단어창떴나('뮤트할 단어 추가', 1_000)) await 단어.창취소누르기();
      await verify('빈 단어가 [뮤트된 단어]에 추가되지 않는다', (await 단어.빈안내읽기()) !== '', true);
    });
  });

  await test.case(FN_FILTER_013, async () => {
    await test.step('단어 입력칸에 공백 3자 입력 후 추가 버튼 선택', async () => {
      await 단어창까지();
      await verify('[뮤트할 단어 추가] 창이 노출된다', await 단어.단어창떴나(), true, { blocker: true });
      await 단어.단어칸넣기('   ');
      if (await 단어.창확인켜졌나()) await 단어.창확인누르기();
      if (await 단어.단어창떴나('뮤트할 단어 추가', 1_000)) await 단어.창취소누르기();
      await verify('공백 단어 줄이 [뮤트된 단어] 목록에 추가된다', (await 단어.떴나(5_000)) && (await 사라질때까지(driver, 뮤트단어화면.빈안내, 10_000)), true);
    });
  });
});
