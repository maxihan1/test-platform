import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 될때까지, 보이나 } from '@platform/kit/parts';
import { z } from 'zod';

import { 앱목록만들기, 앱목록지우기, 확인창버튼글들 } from './helpers/list-filter.helper.js';
import { 뜨는메뉴항목누르기, 목록관리열기, 목록만들기열기, 확인창글보이나, 확인창있으면누르기 } from './helpers/profile.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 목록편집화면 } from './pages/list-edit.page.js';
import { 목록관리화면 } from './pages/lists.page.js';
import { 구성원검색화면, 구성원관리화면 } from './pages/list-members-manage.page.js';

const UI_LIST_004 = defineCase({
  tcId: 'MDA-UI-LIST-004',
  name: '[목록 만들기] 제목이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [목록 관리] 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const FN_LIST_004 = defineCase({
  tcId: 'MDA-FN-LIST-004',
  name: '[목록 만들기] 화면 목록 이름 입력칸 비움 상태에서 [만들기] 선택 시 "비워둘 수 없습니다" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [목록 만들기] 1단계 화면'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_LIST_005 = defineCase({
  tcId: 'MDA-FN-LIST-005',
  name: '[목록 만들기] 화면 목록 이름 입력칸에 공백 3자 입력 후 [만들기] 선택 시 "비워둘 수 없습니다" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [목록 만들기] 1단계 화면'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const UI_LIST_009 = defineCase({
  tcId: 'MDA-UI-LIST-009',
  name: '"QA 목록" 목록명이 든 삭제 확인 팝업이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 앱에서 만든 "QA 목록"'],
  params: z.object({}),
  expected: null,
});

const FN_LIST_014 = defineCase({
  tcId: 'MDA-FN-LIST-014',
  name: '[목록 만들기] 화면 [만들기] 버튼 빠르게 두 번 선택 시 [목록 관리] 화면에 "QA 두번" 목록이 1건 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [목록 만들기] 1단계 화면; 목록 이름 "QA 두번" 입력 상태'],
  params: z.object({}),
  expected: null,
});

const UI_LIST_005 = defineCase({
  tcId: 'MDA-UI-LIST-005',
  name: '[리스트 구성원 관리] 제목이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [목록 만들기] 1단계 화면; 목록 이름 "QA 목록" 입력 상태', '일반 회원 로그인 상태; [리스트 구성원 관리] 2단계 화면'],
  params: null,
  expected: null,
});

const FN_LIST_008 = defineCase({
  tcId: 'MDA-FN-LIST-008',
  name: '[리스트 구성원 관리] 2단계 화면 [추가할 사용자 검색]에 "daily" 입력 시 daily_woo 계정이 검색 결과에 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [리스트 구성원 관리] 2단계 화면; 일반 회원이 시드 daily_woo 팔로우 상태'],
  params: null,
  expected: null,
});

const FN_LIST_009 = defineCase({
  tcId: 'MDA-FN-LIST-009',
  name: '[리스트 구성원 관리] 2단계 화면 [추가할 사용자 검색]에 "fan_ryu" 입력 시 fan_ryu 계정이 검색 결과에 표시되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [리스트 구성원 관리] 2단계 화면; 일반 회원이 시드 fan_ryu 팔로우 안 함 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const FN_LIST_012 = defineCase({
  tcId: 'MDA-FN-LIST-012',
  name: 'mute_jang 프로필 [목록에 추가] 화면에서 [QA 목록] 체크 시 [QA 목록] 체크박스가 체크된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 앱에서 만든 "QA 목록"; 일반 회원이 시드 mute_jang 팔로우 상태'],
  held: '보류 — [목록에 추가] 화면 목록 줄에 체크 상태를 담은 화면 요소가 없다. 아이콘과 목록 이름만 읽힌다 (해 본 것: 20261205090657597-목록에추가.json · [목록에 추가] 화면 열기 1번)',
  params: null,
  expected: null,
});

const FN_LIST_013 = defineCase({
  tcId: 'MDA-FN-LIST-013',
  name: 'mute_jang 프로필 [목록에 추가] 화면에서 [QA 목록] 체크 해제 시 [QA 목록] 체크박스가 체크 해제된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; mute_jang 이 "QA 목록" 구성원인 상태'],
  held: '보류 — [목록에 추가] 화면 목록 줄에 체크 상태를 담은 화면 요소가 없다. 아이콘과 목록 이름만 읽힌다 (해 본 것: 20261205090657597-목록에추가.json · [목록에 추가] 화면 열기 1번)',
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-158',
  name: '목록을 만들며 이름 검사와 구성원 검색을 보고 프로필에서 목록에 넣고 뺀 뒤 지운다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_LIST_004, FN_LIST_004, FN_LIST_005, UI_LIST_009, FN_LIST_014, UI_LIST_005, FN_LIST_008, FN_LIST_009, FN_LIST_012, FN_LIST_013],
});

test(procedure, async ({ driver }) => {
  const 만들기 = new 목록편집화면(driver);
  const 만들기화면인가 = async (): Promise<boolean> => (await 만들기.이름칸보이나(10_000)) && (await 만들기.화면제목읽기()) === '목록 만들기';

  const 목록관리 = new 목록관리화면(driver);

  const 관리 = new 구성원관리화면(driver);
  const 사람검색 = new 구성원검색화면(driver);
  const 둘째단계열기 = async (이름: string): Promise<void> => {
    await 앱목록지우기(driver, 이름);
    await 목록만들기열기(driver);
    await 만들기.이름넣기(이름);
    await 만들기.만들기누르기();
    await 관리.떴나();
  };

  await test.cleanup('앱에서 만든 "QA 목록" · "QA 두번" · "QA 검색 목록" 목록 삭제', async () => {
    await 앱목록지우기(driver, ['QA 검색 목록', 'QA 목록', 'QA 두번']);
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_LIST_004, async () => {
    await test.step('[목록 만들기] 버튼 선택', async () => {
      await 목록만들기열기(driver);
      await verify('[목록 만들기] 화면이 노출된다', await 만들기화면인가(), true, { blocker: true });
      await verify('[목록 만들기] 제목이 노출된다', await 만들기.화면제목읽기(), '목록 만들기');
      await verify('"2개 중 1번째 단계" 문구가 노출된다', await 만들기.단계읽기(), '2개 중 1번째 단계');
      await verify('[목록 이름] 입력칸이 노출된다', await 만들기.이름칸보이나(), true);
      await verify('"답장을 표시할 대상:" 문구가 노출된다', await 만들기.안내보이나('답장을 표시할 대상:'), true);
      await 만들기.답장선택누르기();
      const 선택지 = await 만들기.답장대상들();
      await verify('[없음] 선택지가 노출된다', 선택지.includes('없음'), true);
      await verify('[목록의 구성원] 선택지가 노출된다', 선택지.includes('목록의 구성원'), true);
      await verify('[내가 팔로우 하는 사람] 선택지가 노출된다', 선택지.includes('내가 팔로우 하는 사람'), true);
      if (선택지.length > 0) await driver.back();
      await verify('[팔로우 중인 구성원 숨기기] 스위치가 노출된다', await 만들기.숨기기스위치보이나(), true);
      await verify('[만들기] 버튼이 노출된다', await 만들기.만들기보이나(), true);
    });
  });

  await test.case(FN_LIST_004, async () => {
    await test.step('목록 이름 입력칸 비움 상태에서 [만들기] 선택', async () => {
      await 목록만들기열기(driver);
      await verify('[목록 만들기] 화면이 노출된다', await 만들기화면인가(), true, { blocker: true });
      await 만들기.이름비우기();
      await 만들기.만들기누르기();
      await verify('"비워둘 수 없습니다" 문구가 노출된다', await 만들기.안내보이나('비워둘 수 없습니다'), true);
    });
  });

  await test.case(FN_LIST_005, async () => {
    await test.step('목록 이름 입력칸에 공백 3자 입력 후 [만들기] 선택', async () => {
      await 목록만들기열기(driver);
      await verify('[목록 만들기] 화면이 노출된다', await 만들기화면인가(), true, { blocker: true });
      await 만들기.이름넣기('   ');
      await 만들기.만들기누르기();
      await verify('"비워둘 수 없습니다" 문구가 노출된다', await 만들기.안내보이나('비워둘 수 없습니다'), true);
    });
  });
  await test.case(UI_LIST_009, async () => {
    await test.step('"QA 목록" 목록 만들기', async () => {
      await 앱목록지우기(driver, 'QA 목록');
      await 앱목록만들기(driver, 'QA 목록');
      await 목록관리열기(driver);
      await verify('[목록 관리] 화면에 [QA 목록] 줄이 노출된다', await 목록관리.목록보이나('QA 목록', 10_000), true, { blocker: true });
    });
    await test.step('[QA 목록] 줄 옵션 메뉴 [리스트 삭제] 선택', async () => {
      await 목록관리.옵션누르기('QA 목록');
      await 뜨는메뉴항목누르기(driver, '리스트 삭제');
      await verify('"QA 목록" 목록명이 든 삭제 확인 팝업이 노출된다', await 확인창글보이나(driver, 'QA 목록', 10_000), true);
      const 버튼들 = await 확인창버튼글들(driver);
      await verify('[삭제] 버튼이 노출된다', 버튼들.includes('삭제'), true);
      await verify('[취소] 버튼이 노출된다', 버튼들.includes('취소'), true);
      await 확인창있으면누르기(driver);
    });
  });

  await test.case(FN_LIST_014, async () => {
    await test.step('목록 이름 입력칸에 "QA 두번" 입력', async () => {
      await 앱목록지우기(driver, 'QA 두번');
      await 목록만들기열기(driver);
      await verify('[목록 만들기] 화면이 노출된다', await 만들기화면인가(), true, { blocker: true });
      await 만들기.이름넣기('QA 두번');
    });
    await test.step('[만들기] 버튼 빠르게 두 번 선택', async () => {
      await 만들기.만들기두번누르기();
      await 될때까지(driver, async () => (await 만들기.단계읽기()) !== '2개 중 1번째 단계', 15_000);
      await 목록관리열기(driver);
      await 목록관리.목록보이나('QA 두번', 10_000);
      await verify('[목록 관리] 화면에 "QA 두번" 목록이 1건 표시된다', await 목록관리.목록수세기('QA 두번'), 1);
    });
  });

  await test.case(UI_LIST_005, async () => {
    await test.step('[만들기] 선택', async () => {
      await 앱목록지우기(driver, 'QA 목록');
      await 목록만들기열기(driver);
      await 만들기.이름넣기('QA 목록');
      await verify('[목록 만들기] 1단계 화면에 "QA 목록"이 입력되어 있다', await 만들기.이름읽기(), 'QA 목록', { blocker: true });
      await 만들기.만들기누르기();
      await verify('[리스트 구성원 관리] 제목이 노출된다', await 관리.떴나(), true);
      await verify('"2개 중 2번째 단계" 문구가 노출된다', await 관리.단계글읽기(), '2개 중 2번째 단계');
      await verify('[추가할 사용자 검색] 입력칸이 노출된다', await 관리.검색안내보이나(), true);
      await verify('"아직 구성원이 없습니다" 문구가 노출된다', await 관리.빈안내읽기(), '아직 구성원이 없습니다');
      await verify('[완료] 버튼이 노출된다', await 관리.완료보이나(), true);
    });
    await test.step('구성원 daily_woo 추가', async () => {
      await 관리.검색열기();
      await 사람검색.검색어넣기('daily');
      await 사람검색.결과보이나('daily_woo');
      await 사람검색.추가누르기('daily_woo');
      await 사람검색.뒤로누르기();
      await 관리.떴나();
      await verify('daily_woo 줄에 [제거] 버튼이 노출된다', await 관리.구성원줄버튼글('daily_woo'), '제거');
    });
  });

  await test.case(FN_LIST_008, async () => {
    await test.step('[추가할 사용자 검색]에 "daily" 입력', async () => {
      await 둘째단계열기('QA 검색 목록');
      await verify('[리스트 구성원 관리] 2단계 화면이 노출된다', await 관리.떴나(), true, { blocker: true });
      await 관리.검색열기();
      await 사람검색.검색어넣기('daily');
      await verify('daily_woo 계정이 검색 결과에 표시된다', await 사람검색.결과보이나('daily_woo'), true);
      await 사람검색.뒤로누르기();
    });
  });

  await test.case(FN_LIST_009, async () => {
    await test.step('[추가할 사용자 검색]에 "fan_ryu" 입력', async () => {
      await 둘째단계열기('QA 검색 목록');
      await verify('[리스트 구성원 관리] 2단계 화면이 노출된다', await 관리.떴나(), true, { blocker: true });
      await 관리.검색열기();
      await 사람검색.검색어넣기('fan_ryu');
      await verify('fan_ryu 계정이 검색 결과에 표시되지 않는다', await 사람검색.결과보이나('fan_ryu', 5_000), false);
      await 사람검색.뒤로누르기();
    });
  });

  await test.case(FN_LIST_012, async () => {
    await test.step('mute_jang 프로필 [목록에 추가] 화면에서 [QA 목록] 체크', async () => {
      await verify('앱 화면이 노출된다', await 보이나(driver, 'id=android:id/content'), true, { blocker: true });
      await verify('[QA 목록] 체크박스가 체크된다', false, true);
      await verify('"QA 목록" 구성원 목록에 mute_jang 이 표시된다', false, true);
    });
  });

  await test.case(FN_LIST_013, async () => {
    await test.step('mute_jang 프로필 [목록에 추가] 화면에서 [QA 목록] 체크 해제', async () => {
      await verify('앱 화면이 노출된다', await 보이나(driver, 'id=android:id/content'), true, { blocker: true });
      await verify('[QA 목록] 체크박스가 체크 해제된다', false, true);
      await verify('"QA 목록" 구성원 목록에 mute_jang 이 표시되지 않는다', false, true);
    });
  });
});
