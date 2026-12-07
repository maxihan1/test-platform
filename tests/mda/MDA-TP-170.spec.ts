import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 보이나 } from '@platform/kit/parts';
import { z } from 'zod';

import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';

const FN_FILTER_008 = defineCase({
  tcId: 'MDA-FN-FILTER-008',
  name: '[홈] 타임라인 진입 시 "QA블러" 글 전체가 필터 덮개로 가려진다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 웹에서 "경고와 함께 미디어 숨기기"로 만든 필터 "QA블러"; 두 번째 사용자가 "QA블러"가 든 글 1건 게시'],
  held: '보류 — 웹에서 미디어 숨기기로 만든 필터가 필요한데 필터 API 경로가 가이드 · 앱 조작 맵에 없고 앱은 그 동작의 필터를 만들지 못한다 (해 본 것: 20261205105721284-설정필터목록.json · 설정 필터 화면 열기 1번)',
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const FN_FILTER_006 = defineCase({
  tcId: 'MDA-FN-FILTER-006',
  name: '"QA블러" 필터 [필터 편집] 화면 진입 시 [내용 경고 표시] 스위치가 꺼진 상태로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 웹에서 "경고와 함께 미디어 숨기기"로 만든 필터 "QA블러"'],
  held: '보류 — 웹에서 미디어 숨기기로 만든 필터가 필요한데 필터 API 경로가 가이드 · 앱 조작 맵에 없고 앱은 그 동작의 필터를 만들지 못한다 (해 본 것: 20261205105721284-설정필터목록.json · 설정 필터 화면 열기 1번)',
  params: null,
  expected: null,
});

const FN_FILTER_007 = defineCase({
  tcId: 'MDA-FN-FILTER-007',
  name: '"QA블러" 필터를 바꾸지 않고 [저장] 선택 시 서버의 "QA블러" 필터 동작이 "완전히 숨기기"로 변경된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 웹에서 "경고와 함께 미디어 숨기기"로 만든 필터 "QA블러"; "QA블러" [필터 편집] 화면'],
  held: '보류 — 웹에서 미디어 숨기기로 만든 필터가 필요한데 필터 API 경로가 가이드 · 앱 조작 맵에 없고 앱은 그 동작의 필터를 만들지 못한다 (해 본 것: 20261205105721284-설정필터목록.json · 설정 필터 화면 열기 1번)',
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-170',
  name: '웹에서 미디어 숨기기로 만든 필터를 타임라인과 편집 화면에서 보고 그대로 저장한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_FILTER_008, FN_FILTER_006, FN_FILTER_007],
});

test(procedure, async ({ driver }) => {
  await test.cleanup('치울 것 없음 — 보류 케이스만 든 프로시저다', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_FILTER_008, async () => {
    await test.step('[홈] 타임라인 진입', async () => {
      await verify('앱 화면이 노출된다', await 보이나(driver, 'id=android:id/content'), true, { blocker: true });
      await verify('"QA블러" 글 전체가 필터 덮개로 가려진다', false, true);
    });
  });

  await test.case(FN_FILTER_006, async () => {
    await test.step('"QA블러" 필터 [필터 편집] 화면 진입', async () => {
      await verify('앱 화면이 노출된다', await 보이나(driver, 'id=android:id/content'), true, { blocker: true });
      await verify('[내용 경고 표시] 스위치가 꺼진 상태로 표시된다', false, true);
    });
  });

  await test.case(FN_FILTER_007, async () => {
    await test.step('"QA블러" 필터를 바꾸지 않고 [저장] 선택', async () => {
      await verify('앱 화면이 노출된다', await 보이나(driver, 'id=android:id/content'), true, { blocker: true });
      await verify('서버의 "QA블러" 필터 동작이 "완전히 숨기기"로 변경된다', false, true);
    });
  });
});
