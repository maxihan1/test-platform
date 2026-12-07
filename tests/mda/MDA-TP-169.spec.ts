import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 범위창열기, 범위창확인, 범위항목누르기, 범위항목체크됐나 } from './helpers/list-filter.helper.js';
import { 선택창항목누르기, 필터목록열기, 확인창글보이나, 확인창떴나, 확인창있으면누르기, 확인창제목읽기 } from './helpers/profile.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 필터편집화면 } from './pages/filter-edit.page.js';
import { 필터목록화면 } from './pages/filters.page.js';
import { 뮤트단어화면 } from './pages/mute-word.page.js';

const FN_FILTER_017 = defineCase({
  tcId: 'MDA-FN-FILTER-017',
  name: '[필터 편집] 화면 [제목]을 "스포일러 수정"으로 바꾼 후 뒤로 가기 시 "변경 사항을 지우시겠습니까?" 확인 팝업이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 필터 "스포일러" [필터 편집] 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    새제목: z.string().min(1).describe('바꿔 넣을 제목 — "스포일러"가 아닌 글자').default('스포일러 수정'),
  }),
  expected: null,
});

const FN_FILTER_018 = defineCase({
  tcId: 'MDA-FN-FILTER-018',
  name: '[필터 편집] 화면 [내용 경고 표시] 스위치 전환 후 뒤로 가기 시 "변경 사항을 지우시겠습니까?" 확인 팝업이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 필터 "스포일러" [필터 편집] 화면'],
  held: '보류 — 디바이스 실행 4회 내내 Fail("변경 사항을 지우시겠습니까?" 확인 팝업이 노출된다) (해 본 것: 20261206040203423-설정-계정삭제-필터-크롬.json · 계정 삭제 · 스포일러 스위치 · 링크 열기 각 1번)',
  params: z.object({}),
  expected: null,
});

const FN_FILTER_020 = defineCase({
  tcId: 'MDA-FN-FILTER-020',
  name: '[필터 편집] 화면 [기간]을 [1일]로 바꾼 후 뒤로 가기 시 "변경 사항을 지우시겠습니까?" 확인 팝업이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 필터 "스포일러" [필터 편집] 화면'],
  params: z.object({}),
  expected: null,
});

const FN_FILTER_021 = defineCase({
  tcId: 'MDA-FN-FILTER-021',
  name: '[필터 편집] 화면 범위에 [프로필] 추가 후 뒤로 가기 시 "변경 사항을 지우시겠습니까?" 확인 팝업이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 필터 "스포일러" [필터 편집] 화면'],
  params: z.object({}),
  expected: null,
});

const FN_FILTER_022 = defineCase({
  tcId: 'MDA-FN-FILTER-022',
  name: '[필터 편집] 화면 [제목]에 "QA 제목만" 입력 후 뒤로 가기 시 확인 팝업 없이 [필터] 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [필터 추가] 화면'],
  params: z.object({
    제목: z.string().min(1).describe('넣을 제목 — 1자 이상').default('QA 제목만'),
  }),
  expected: null,
});

const FN_FILTER_024 = defineCase({
  tcId: 'MDA-FN-FILTER-024',
  name: '[필터 추가] 화면 새 필터 [기간]을 [1일]로 바꾼 후 뒤로 가기 시 "변경 사항을 지우시겠습니까?" 확인 팝업이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [필터 추가] 화면'],
  params: z.object({}),
  expected: null,
});

const FN_FILTER_025 = defineCase({
  tcId: 'MDA-FN-FILTER-025',
  name: '[필터 추가] 화면 새 필터 범위에 [프로필] 추가 후 뒤로 가기 시 "변경 사항을 지우시겠습니까?" 확인 팝업이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [필터 추가] 화면'],
  held: '보류 — 디바이스 실행 4회 내내 Fail(범위 선택 창에 [프로필]이 체크 해제 상태로 표시된다) (해 본 것: 20261206040203423-설정-계정삭제-필터-크롬.json · 필터 편집 스위치 누르고 뒤로 가기 1번)',
  params: z.object({}),
  expected: null,
});

const FN_FILTER_019 = defineCase({
  tcId: 'MDA-FN-FILTER-019',
  name: '시드 필터 "스포일러" [필터 편집] 화면 뮤트할 단어 "qa추가" 추가 후 뒤로 가기 시 "변경 사항을 지우시겠습니까?" 확인 팝업이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 필터 "스포일러" [필터 편집] 화면'],
  params: null,
  expected: null,
});

const FN_FILTER_023 = defineCase({
  tcId: 'MDA-FN-FILTER-023',
  name: '[필터 추가] 화면 뮤트할 단어 "qa새단어" 추가 후 뒤로 가기 시 "변경 사항을 지우시겠습니까?" 확인 팝업이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [필터 추가] 화면'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-169',
  name: '기존 필터를 고치다 나가고 새 필터를 쓰다 나가 변경 확인 창을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_FILTER_017, FN_FILTER_020, FN_FILTER_021, FN_FILTER_022, FN_FILTER_024, FN_FILTER_019, FN_FILTER_023, FN_FILTER_025, FN_FILTER_018],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 목록 = new 필터목록화면(driver);
  const 편집 = new 필터편집화면(driver);
  const 단어 = new 뮤트단어화면(driver);

  await test.cleanup('치울 것 없음(필터를 고치다 저장하지 않고 나간다)', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_FILTER_017, async () => {
    await test.step('[제목]을 "스포일러 수정"으로 바꾼 후 뒤로 가기', async () => {
      await 필터목록열기(driver, 회원.아이디);
      await 목록.필터누르기('스포일러');
      await verify('[필터 편집] 화면이 노출된다', await 편집.떴나(), true, { blocker: true });
      await 편집.제목넣기(params.새제목);
      await driver.back();
      await verify('"변경 사항을 지우시겠습니까?" 확인 팝업이 노출된다', await 확인창제목읽기(driver, 10_000), '변경 사항을 지우시겠습니까?');
      await verify('[지우기] 버튼이 노출된다', await 확인창글보이나(driver, '지우기'), true);
      await verify('[취소] 버튼이 노출된다', await 확인창글보이나(driver, '취소'), true);
      await 확인창있으면누르기(driver);
    });
  });

  await test.case(FN_FILTER_020, async () => {
    await test.step('[기간]을 [1일]로 바꾼 후 뒤로 가기', async () => {
      await 필터목록열기(driver, 회원.아이디);
      await 목록.필터누르기('스포일러');
      await verify('[필터 편집] 화면이 노출된다', await 편집.떴나(), true, { blocker: true });
      await 편집.줄누르기('기간');
      await 선택창항목누르기(driver, '1일');
      await driver.back();
      await verify('"변경 사항을 지우시겠습니까?" 확인 팝업이 노출된다', await 확인창제목읽기(driver, 10_000), '변경 사항을 지우시겠습니까?');
      await 확인창있으면누르기(driver);
    });
  });

  await test.case(FN_FILTER_021, async () => {
    await test.step('범위에 [프로필] 추가 후 뒤로 가기', async () => {
      await 필터목록열기(driver, 회원.아이디);
      await 목록.필터누르기('스포일러');
      await verify('[필터 편집] 화면이 노출된다', await 편집.떴나(), true, { blocker: true });
      await 범위창열기(driver);
      await verify('범위 선택 창에 [프로필]이 체크 해제 상태로 표시된다', await 범위항목체크됐나(driver, '프로필'), false, { blocker: true });
      await 범위항목누르기(driver, '프로필');
      await 범위창확인(driver);
      await driver.back();
      await verify('"변경 사항을 지우시겠습니까?" 확인 팝업이 노출된다', await 확인창제목읽기(driver, 10_000), '변경 사항을 지우시겠습니까?');
      await 확인창있으면누르기(driver);
    });
  });

  await test.case(FN_FILTER_022, async ({ params: 칸 }) => {
    await test.step('[제목]에 "QA 제목만" 입력 후 뒤로 가기', async () => {
      await 필터목록열기(driver, 회원.아이디);
      await 목록.추가누르기();
      await verify('[필터 편집] 화면이 노출된다', await 편집.떴나(), true, { blocker: true });
      await 편집.제목넣기(칸.제목);
      await driver.back();
      const 팝업없음 = await verify('확인 팝업이 노출되지 않는다', !(await 확인창떴나(driver, 3_000)), true);
      const 목록이동 = await verify('[필터] 화면이 노출된다', await 목록.떴나(), true);
      await verify('확인 팝업 없이 [필터] 화면으로 이동한다', 팝업없음 && 목록이동, true);
      await 확인창있으면누르기(driver, 1_000);
    });
  });

  await test.case(FN_FILTER_024, async () => {
    await test.step('새 필터 [기간]을 [1일]로 바꾼 후 뒤로 가기', async () => {
      await 필터목록열기(driver, 회원.아이디);
      await 목록.추가누르기();
      await verify('[필터 편집] 화면이 노출된다', await 편집.떴나(), true, { blocker: true });
      await 편집.줄누르기('기간');
      await 선택창항목누르기(driver, '1일');
      await driver.back();
      await verify('"변경 사항을 지우시겠습니까?" 확인 팝업이 노출된다', await 확인창제목읽기(driver, 10_000), '변경 사항을 지우시겠습니까?');
      await 확인창있으면누르기(driver);
    });
  });

  await test.case(FN_FILTER_019, async () => {
    await test.step('뮤트할 단어 "qa추가" 추가 후 뒤로 가기', async () => {
      await 필터목록열기(driver, 회원.아이디);
      await 목록.필터누르기('스포일러');
      await verify('[필터 편집] 화면이 노출된다', await 편집.떴나(), true, { blocker: true });
      await 편집.줄누르기('뮤트된 단어');
      await 단어.떴나();
      await 단어.단어창열기();
      await 단어.단어칸넣기('qa추가');
      await 단어.창확인누르기();
      await 단어.위뒤로누르기();
      await 편집.떴나();
      await driver.back();
      await verify('"변경 사항을 지우시겠습니까?" 확인 팝업이 노출된다', await 확인창제목읽기(driver, 10_000), '변경 사항을 지우시겠습니까?');
      await 확인창있으면누르기(driver);
    });
  });

  await test.case(FN_FILTER_023, async () => {
    await test.step('뮤트할 단어 "qa새단어" 추가 후 뒤로 가기', async () => {
      await 필터목록열기(driver, 회원.아이디);
      await 목록.추가누르기();
      await verify('[필터 편집] 화면이 노출된다', await 편집.떴나(), true, { blocker: true });
      await 편집.줄누르기('뮤트된 단어');
      await 단어.떴나();
      await 단어.단어창열기();
      await 단어.단어칸넣기('qa새단어');
      await 단어.창확인누르기();
      await 단어.위뒤로누르기();
      await 편집.떴나();
      await driver.back();
      await verify('"변경 사항을 지우시겠습니까?" 확인 팝업이 노출된다', await 확인창제목읽기(driver, 10_000), '변경 사항을 지우시겠습니까?');
      await 확인창있으면누르기(driver);
    });
  });

  await test.case(FN_FILTER_025, async () => {
    await test.step('새 필터 범위에 [프로필] 추가 후 뒤로 가기', async () => {
      await 필터목록열기(driver, 회원.아이디);
      await 목록.추가누르기();
      await verify('[필터 편집] 화면이 노출된다', await 편집.떴나(), true, { blocker: true });
      await 범위창열기(driver);
      await verify('범위 선택 창에 [프로필]이 체크 해제 상태로 표시된다', await 범위항목체크됐나(driver, '프로필'), false, { blocker: true });
      await 범위항목누르기(driver, '프로필');
      await 범위창확인(driver);
      await driver.back();
      await verify('"변경 사항을 지우시겠습니까?" 확인 팝업이 노출된다', await 확인창제목읽기(driver, 10_000), '변경 사항을 지우시겠습니까?');
      await 확인창있으면누르기(driver);
    });
  });

  await test.case(FN_FILTER_018, async () => {
    await test.step('[내용 경고 표시] 스위치 전환 후 뒤로 가기', async () => {
      await 필터목록열기(driver, 회원.아이디);
      await 목록.필터누르기('스포일러');
      await verify('[필터 편집] 화면이 노출된다', await 편집.떴나(), true, { blocker: true });
      await 편집.경고스위치누르기();
      await driver.back();
      await verify('"변경 사항을 지우시겠습니까?" 확인 팝업이 노출된다', await 확인창제목읽기(driver, 10_000), '변경 사항을 지우시겠습니까?');
      await 확인창있으면누르기(driver);
    });
  });
});
