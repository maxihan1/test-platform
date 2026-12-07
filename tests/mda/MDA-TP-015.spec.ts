import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글주소로상세열기, 글주소만들기, 내글상세열기, 인용카드사라졌나, 인용글쓰기열기 } from './helpers/compose.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글올리기, 내글비우기, 사람글찾기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 글쓰기화면 } from './pages/compose.page.js';
import { 글상세화면 } from './pages/status-detail.page.js';
import { 공개범위시트 } from './pages/visibility-sheet.page.js';

const UI_THREAD_011 = defineCase({
  tcId: 'MDA-UI-THREAD-011',
  name: '[부스트] 시트에 [인용하기] 항목이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 hana_photo 사진 3장 글 상세 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    인용할글: z.string().min(1).describe('인용할 시드 hana_photo 글 본문 일부 — 사진 3장이 붙은 공개 글').default('오늘 아침 한강 산책길'),
  }),
  expected: null,
});

const UI_COMPOSE_006 = defineCase({
  tcId: 'MDA-UI-COMPOSE-006',
  name: '본문 입력칸에 "대화에 무언가를 추가하세요" 힌트가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 hana_photo 사진 3장 글 상세 화면'],
  params: z.object({}),
  expected: null,
});

const UI_COMPOSE_013 = defineCase({
  tcId: 'MDA-UI-COMPOSE-013',
  name: '[미디어 추가] 버튼이 비활성화된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 hana_photo 사진 3장 글 상세 화면'],
  params: z.object({}),
  expected: null,
});

const UI_THREAD_012 = defineCase({
  tcId: 'MDA-UI-THREAD-012',
  name: '인용 카드가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 hana_photo 사진 3장 글 상세 화면'],
  params: z.object({}),
  expected: null,
});

const FN_THREAD_004 = defineCase({
  tcId: 'MDA-FN-THREAD-004',
  name: '[새 게시물] 화면 [인용 취소] 버튼 선택 시 인용 카드가 노출되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 hana_photo 사진 3장 글 인용 [새 게시물] 화면'],
  params: z.object({}),
  expected: null,
});

const FN_THREAD_003 = defineCase({
  tcId: 'MDA-FN-THREAD-003',
  name: '[새 게시물] 화면 내 글 [부스트] 시트의 [인용하기] 선택 시 내 글 인용 카드가 붙은 [새 게시물] 화면이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원 공개 글 1건; 내 글 상세 화면'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_084 = defineCase({
  tcId: 'MDA-FN-COMPOSE-084',
  name: '[새 게시물] 화면 팔로워 공개 인용 글 [게시] 버튼 선택 시 "Share with followers and mentioned users?" 창이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 hana_photo 사진 3장 글 인용 [새 게시물] 화면; 본문 입력칸에 "QA 팔로워 인용" 입력 상태; 공개 범위 "팔로워" 선택 상태'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_085 = defineCase({
  tcId: 'MDA-FN-COMPOSE-085',
  name: '[새 게시물] 화면 내 글 팔로워 공개 인용 [게시] 버튼 선택 시 "Share with followers and mentioned users?" 창이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 내 글 인용 [새 게시물] 화면; 본문 입력칸에 "QA 내 글 팔로워 인용" 입력 상태; 공개 범위 "팔로워" 선택 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-015',
  name: '인용 — 남의 글과 내 글을 인용해 글쓰기를 열고 팔로워 공개로 게시해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_THREAD_011, UI_COMPOSE_006, UI_COMPOSE_013, UI_THREAD_012, FN_THREAD_004, FN_THREAD_003, FN_COMPOSE_084, FN_COMPOSE_085],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 글쓰기 = new 글쓰기화면(driver);
  const 상세 = new 글상세화면(driver);
  const 시트 = new 공개범위시트(driver);
  const 내글 = 'QA MDA-TP-015 인용할 내 글';
  let 인용할주소 = '';

  await test.cleanup('올린 내 글과 인용 글 삭제', async () => {
    await 내글비우기(회원, 'QA MDA-TP-015');
    await 내글비우기(회원, 'QA 팔로워 인용');
    await 내글비우기(회원, 'QA 내 글 팔로워 인용');
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    인용할주소 = 글주소만들기('hana_photo', await 사람글찾기(회원, 'hana_photo', params.인용할글));
    await 글올리기(회원, 내글);
  });

  await test.case(UI_THREAD_011, async () => {
    await test.step('시드 hana_photo 사진 3장 글 상세 화면 진입', async () => {
      await 글주소로상세열기(driver, 인용할주소);
    });
    await test.step('글 [부스트] 버튼 선택', async () => {
      await verify('[글 상세] 화면이 노출된다', await 상세.떴나(), true, { blocker: true });
      await 상세.부스트누르기(params.인용할글);
      await verify('[부스트] 시트에 [인용하기] 항목이 노출된다', (await 상세.부스트시트항목들읽기()).includes('인용하기'), true);
    });
  });

  await test.case(UI_COMPOSE_006, async () => {
    await test.step('인용 [새 게시물] 화면 진입', async () => {
      await 글주소로상세열기(driver, 인용할주소);
      await verify('[글 상세] 화면이 노출된다', await 상세.떴나(), true, { blocker: true });
      await 상세.인용열기(params.인용할글);
      await verify('본문 입력칸에 "대화에 무언가를 추가하세요" 힌트가 노출된다', await 글쓰기.본문힌트읽기(), '대화에 무언가를 추가하세요');
    });
  });

  await test.case(UI_COMPOSE_013, async () => {
    await test.step('[부스트] 시트의 [인용하기] 선택', async () => {
      await 글주소로상세열기(driver, 인용할주소);
      await verify('[글 상세] 화면이 노출된다', await 상세.떴나(), true, { blocker: true });
      await 상세.부스트누르기(params.인용할글);
      await 상세.인용하기누르기();
      await 글쓰기.떴나();
      await verify('[미디어 추가] 버튼이 비활성화된다', await 글쓰기.도구버튼켜졌나('미디어 추가'), false);
      await verify('[투표 추가] 버튼이 비활성화된다', await 글쓰기.도구버튼켜졌나('투표 추가'), false);
    });
  });

  await test.case(UI_THREAD_012, async () => {
    await test.step('인용 글쓰기 인용 카드 영역 진입', async () => {
      await 인용글쓰기열기(driver, 인용할주소, params.인용할글);
      await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await verify('인용 카드가 노출된다', await 글쓰기.인용카드보이나(), true);
      await verify('접근성 설명이 "인용 취소"인 제거 버튼이 노출된다', await 글쓰기.인용취소보이나(), true);
    });
  });

  await test.case(FN_THREAD_004, async () => {
    await test.step('[인용 취소] 버튼 선택', async () => {
      await 인용글쓰기열기(driver, 인용할주소, params.인용할글);
      await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await 글쓰기.인용취소누르기();
      await verify('인용 카드가 노출되지 않는다', await 인용카드사라졌나(driver), true);
    });
  });

  await test.case(FN_THREAD_003, async () => {
    await test.step('내 공개 글 상세 화면 진입', async () => {
      await 내글상세열기(driver, 내글);
    });
    await test.step('내 글 [부스트] 시트의 [인용하기] 선택', async () => {
      await verify('[글 상세] 화면이 노출된다', await 상세.떴나(), true, { blocker: true });
      await 상세.인용열기(내글);
      await verify('내 글 인용 카드가 붙은 [새 게시물] 화면이 노출된다', await 글쓰기.인용카드보이나(), true);
    });
  });

  await test.case(FN_COMPOSE_084, async () => {
    await test.step('시드 hana_photo 글 인용 후 본문 입력과 공개 범위 "팔로워" 선택', async () => {
      await 인용글쓰기열기(driver, 인용할주소, params.인용할글);
      await 글쓰기.본문넣기('QA 팔로워 인용');
      await 글쓰기.공개범위누르기();
      await 시트.공개범위고르기('팔로워');
      await 시트.저장누르기();
    });
    await test.step('팔로워 공개 인용 글 [게시] 버튼 선택', async () => {
      await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await 글쓰기.게시누르기();
      await verify('"Share with followers and mentioned users?" 창이 노출된다', await 글쓰기.창제목읽기(), 'Share with followers and mentioned users?');
      const 버튼들 = await 글쓰기.창버튼들읽기();
      await verify('[Publish post] 버튼이 노출된다', 버튼들.includes('Publish post'), true);
      await verify('[Back to editing] 버튼이 노출된다', 버튼들.includes('Back to editing'), true);
    });
  });

  await test.case(FN_COMPOSE_085, async () => {
    await test.step('내 글 인용 후 본문 입력과 공개 범위 "팔로워" 선택', async () => {
      await 내글상세열기(driver, 내글);
      await 상세.인용열기(내글);
      await 글쓰기.본문넣기('QA 내 글 팔로워 인용');
      await 글쓰기.공개범위누르기();
      await 시트.공개범위고르기('팔로워');
      await 시트.저장누르기();
    });
    await test.step('내 글 팔로워 공개 인용 [게시] 버튼 선택', async () => {
      await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await 글쓰기.게시누르기();
      await verify('"Share with followers and mentioned users?" 창이 노출되지 않는다', await 글쓰기.창떴나(5_000), false);
    });
  });
});
