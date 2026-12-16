import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 뒤로보냈다오기, 사라질때까지, 폰상태에서 } from '@platform/kit/parts';
import { z } from 'zod';

import { 앱목록있게, 앱목록지우기 } from './helpers/list-filter.helper.js';
import { 목록관리열기, 목록만들기열기, 확인창떴나 } from './helpers/profile.helper.js';
import { 끊김안내닫기, 끊김안내떴나 } from './helpers/signup.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 목록편집화면 } from './pages/list-edit.page.js';
import { 목록타임라인화면 } from './pages/list-timeline.page.js';
import { 목록관리화면 } from './pages/lists.page.js';
import { 구성원검색화면, 구성원관리화면 } from './pages/list-members-manage.page.js';

const FN_LIST_002 = defineCase({
  tcId: 'MDA-FN-LIST-002',
  name: '[목록 만들기] 화면 목록 이름 입력칸에 "QA 뒤로" 입력 후 뒤로 가기 시 확인 창 없이 [목록 관리] 화면으로 돌아오고 QA 뒤로 목록은 만들어지지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [목록 만들기] 1단계 화면'],
  techniques: ['오류 추정'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const FN_LIST_003 = defineCase({
  tcId: 'MDA-FN-LIST-003',
  name: '[목록 만들기] 화면 목록 이름 입력칸에 "QA 내림" 입력 후 앱을 5초 내렸다 올리기 시 목록 이름 입력칸에 "QA 내림"이 남아 있다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [목록 만들기] 1단계 화면'],
  techniques: ['오류 추정'],
  params: z.object({}),
  expected: null,
});

const FN_LIST_001 = defineCase({
  tcId: 'MDA-FN-LIST-001',
  name: '[목록 만들기] 화면 통신 끊긴 상태에서 목록 이름 "QA 끊김"으로 [만들기] 선택 시 끊김 안내가 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [목록 만들기] 1단계 화면'],
  techniques: ['오류 추정'],
  params: z.object({}),
  expected: null,
});

const FN_LIST_010 = defineCase({
  tcId: 'MDA-FN-LIST-010',
  name: '[목록 관리] 화면 목록 이름을 "QA 편집 수정"으로 바꾼 후 뒤로 가기 시 입력한 "QA 편집 수정"이 말없이 사라지지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 앱에서 만든 "QA 편집 목록" [목록 관리] 화면'],
  techniques: ['오류 추정'],
  params: z.object({}),
  expected: null,
});

const FN_LIST_011 = defineCase({
  tcId: 'MDA-FN-LIST-011',
  name: '[목록 관리] 화면 목록 이름을 "QA 편집 내림"으로 바꾼 후 앱을 5초 내렸다 올리기 시 목록 이름 입력칸에 "QA 편집 내림"이 남아 있다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 앱에서 만든 "QA 편집 목록" [목록 관리] 화면'],
  techniques: ['오류 추정'],
  params: z.object({}),
  expected: null,
});

const FN_LIST_006 = defineCase({
  tcId: 'MDA-FN-LIST-006',
  name: '[리스트 구성원 관리] 2단계 화면 [추가할 사용자 검색]에 "daily" 입력 후 뒤로 가기 시 검색 화면이 닫히고 [리스트 구성원 관리] 화면으로 돌아온다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [리스트 구성원 관리] 2단계 화면'],
  techniques: ['오류 추정'],
  params: null,
  expected: null,
});

const FN_LIST_007 = defineCase({
  tcId: 'MDA-FN-LIST-007',
  name: '[리스트 구성원 관리] 2단계 화면 [추가할 사용자 검색]에 "mute" 입력 후 앱을 5초 내렸다 올리기 시 [추가할 사용자 검색] 입력칸에 "mute"가 남아 있다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [리스트 구성원 관리] 2단계 화면'],
  techniques: ['오류 추정'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-159',
  name: '목록 만들기 · 구성원 검색 · 목록 편집 화면에서 입력 중 뒤로 가거나 앱을 내렸다 올리고 통신을 끊어 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_LIST_002, FN_LIST_003, FN_LIST_001, FN_LIST_010, FN_LIST_011, FN_LIST_006, FN_LIST_007],
});

test(procedure, async ({ driver }) => {
  const 만들기 = new 목록편집화면(driver);
  const 만들기화면인가 = async (): Promise<boolean> => (await 만들기.이름칸보이나(10_000)) && (await 만들기.화면제목읽기()) === '목록 만들기';

  const 목록관리 = new 목록관리화면(driver);
  const 타임라인 = new 목록타임라인화면(driver);
  const 편집목록 = 'QA 편집 목록';

  const 관리 = new 구성원관리화면(driver);
  const 사람검색 = new 구성원검색화면(driver);
  const 둘째단계열기 = async (이름: string): Promise<void> => {
    await 앱목록지우기(driver, 이름);
    await 목록만들기열기(driver);
    await 만들기.이름넣기(이름);
    await 만들기.만들기누르기();
    await 관리.떴나();
  };

  await test.cleanup('앱에서 만든 "QA 뒤로" · "QA 끊김" · "QA 편집 목록" · "QA 입력 목록" 목록 삭제', async () => {
    await 앱목록지우기(driver, ['QA 뒤로', 'QA 입력 목록', 'QA 끊김', 편집목록, 'QA 편집 수정', 'QA 편집 내림']);
  });

  const 편집목록관리열기 = async (): Promise<void> => {
    await 앱목록지우기(driver, ['QA 편집 수정', 'QA 편집 내림']);
    await 앱목록있게(driver, 편집목록);
    await 목록관리열기(driver);
    await 목록관리.목록누르기(편집목록);
    await 타임라인.관리누르기();
  };

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_LIST_002, async () => {
    await test.step('목록 이름 입력칸에 "QA 뒤로" 입력 후 뒤로 가기', async () => {
      await 앱목록지우기(driver, 'QA 뒤로');
      await 목록만들기열기(driver);
      await verify('[목록 만들기] 화면이 노출된다', await 만들기화면인가(), true, { blocker: true });
      await 만들기.이름넣기('QA 뒤로');
      await driver.back();
      const 물었다 = await 확인창떴나(driver, 5_000);
      const 돌아왔다 = !물었다 && (await 목록관리.떴나(10_000));
      if (물었다) await driver.back();
      await 목록관리열기(driver);
      const 안만들어짐 = !(await 목록관리.목록보이나('QA 뒤로', 3_000));
      await verify('확인 창 없이 [목록 관리] 화면으로 돌아오고 QA 뒤로 목록은 만들어지지 않는다', 돌아왔다 && 안만들어짐, true);
    });
  });

  await test.case(FN_LIST_003, async () => {
    await test.step('목록 이름 입력칸에 "QA 내림" 입력 후 앱을 5초 내렸다 올리기', async () => {
      await 목록만들기열기(driver);
      await verify('[목록 만들기] 화면이 노출된다', await 만들기화면인가(), true, { blocker: true });
      await 만들기.이름넣기('QA 내림');
      await 뒤로보냈다오기(driver, 5);
      await 만들기.이름칸보이나(10_000);
      await verify('목록 이름 입력칸에 "QA 내림"이 남아 있다', await 만들기.이름읽기(), 'QA 내림');
    });
  });
  await test.case(FN_LIST_001, async () => {
    await test.step('통신 끊긴 상태에서 목록 이름 "QA 끊김"으로 [만들기] 선택', async () => {
      await 앱목록지우기(driver, 'QA 끊김');
      await 목록만들기열기(driver);
      await verify('[목록 만들기] 화면이 노출된다', await 만들기화면인가(), true, { blocker: true });
      await 만들기.이름넣기('QA 끊김');
      let 안내 = false;
      await 폰상태에서(driver, { 네트워크: '끊김' }, async () => {
        await 만들기.만들기누르기();
        안내 = await 끊김안내떴나(driver, 15_000);
      });
      await verify('끊김 안내가 표시된다', 안내, true);
      await 끊김안내닫기(driver);
      await 목록관리열기(driver);
      await 목록관리.목록보이나('QA 끊김', 10_000);
      await verify('다시 연결된 뒤 "QA 끊김" 목록이 2건 이상 표시되지 않는다', (await 목록관리.목록수세기('QA 끊김')) < 2, true);
    });
  });

  await test.case(FN_LIST_010, async () => {
    await test.step('"QA 편집 목록" [목록 관리] 화면 진입', async () => {
      await 편집목록관리열기();
      await verify('[목록 관리] 화면 목록 이름 입력칸에 "QA 편집 목록"이 표시된다', await 만들기.이름읽기(), 편집목록, { blocker: true });
    });
    await test.step('목록 이름을 "QA 편집 수정"으로 바꾼 후 뒤로 가기', async () => {
      await 만들기.이름넣기('QA 편집 수정');
      await driver.back();
      const 물었다 = await 확인창떴나(driver, 5_000);
      const 남았다 = !물었다 && (await 만들기.이름칸보이나(1_000)) && (await 만들기.이름읽기()) === 'QA 편집 수정';
      let 저장됐다 = false;
      if (!물었다 && !남았다) {
        await 목록관리열기(driver);
        저장됐다 = await 목록관리.목록보이나('QA 편집 수정', 10_000);
      }
      await verify('입력한 "QA 편집 수정"이 말없이 사라지지 않는다', 물었다 || 남았다 || 저장됐다, true);
    });
  });

  await test.case(FN_LIST_011, async () => {
    await test.step('"QA 편집 목록" [목록 관리] 화면 다시 진입', async () => {
      await 편집목록관리열기();
      await verify('[목록 관리] 화면 목록 이름 입력칸에 "QA 편집 목록"이 표시된다', await 만들기.이름읽기(), 편집목록, { blocker: true });
    });
    await test.step('목록 이름을 "QA 편집 내림"으로 바꾼 후 앱을 5초 내렸다 올리기', async () => {
      await 만들기.이름넣기('QA 편집 내림');
      await 뒤로보냈다오기(driver, 5);
      await 만들기.이름칸보이나(10_000);
      await verify('목록 이름 입력칸에 "QA 편집 내림"이 남아 있다', await 만들기.이름읽기(), 'QA 편집 내림');
    });
  });

  await test.case(FN_LIST_006, async () => {
    await test.step('[추가할 사용자 검색]에 "daily" 입력 후 뒤로 가기', async () => {
      await 둘째단계열기('QA 입력 목록');
      await verify('[리스트 구성원 관리] 2단계 화면이 노출된다', await 관리.떴나(), true, { blocker: true });
      await 관리.검색열기();
      await 사람검색.검색어넣기('daily');
      await driver.back();
      const 닫혔다 = await 사라질때까지(driver, 구성원검색화면.검색칸, 5_000);
      const 돌아왔다 = 닫혔다 && (await 관리.떴나(10_000));
      await verify('검색 화면이 닫히고 [리스트 구성원 관리] 화면으로 돌아온다', 돌아왔다, true);
    });
  });

  await test.case(FN_LIST_007, async () => {
    await test.step('[추가할 사용자 검색]에 "mute" 입력 후 앱을 5초 내렸다 올리기', async () => {
      await 둘째단계열기('QA 입력 목록');
      await verify('[리스트 구성원 관리] 2단계 화면이 노출된다', await 관리.떴나(), true, { blocker: true });
      await 관리.검색열기();
      await 사람검색.검색어넣기('mute');
      await 뒤로보냈다오기(driver, 5);
      await 사람검색.떴나(10_000);
      await verify('[추가할 사용자 검색] 입력칸에 "mute"가 남아 있다', await 사람검색.검색칸읽기(), 'mute');
    });
  });
});
