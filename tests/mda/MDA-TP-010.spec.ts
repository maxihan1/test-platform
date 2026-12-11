import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 앱id } from './helpers/app.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 요소글자빨간가 } from './helpers/png.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 새게시물새로열기 } from './helpers/compose.helper.js';
import { 글쓰기화면 } from './pages/compose.page.js';

const 투표옵션영역 = 앱id('poll_options');

const FN_COMPOSE_021 = defineCase({
  tcId: 'MDA-FN-COMPOSE-021',
  name: '[새 게시물] 화면 투표 옵션 2에 50자 입력 시 [게시] 버튼이 활성화된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸에 "QA 투표" 입력 상태; [투표 추가] 켬 상태; 투표 옵션 1에 "사과" 입력 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const FN_COMPOSE_022 = defineCase({
  tcId: 'MDA-FN-COMPOSE-022',
  name: '[새 게시물] 화면 투표 옵션 2에 51자 입력 시 [게시] 버튼은 활성화 상태로 남고 투표 옵션 2 입력칸이 오류 테두리로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸에 "QA 투표" 입력 상태; [투표 추가] 켬 상태; 투표 옵션 1에 "사과" 입력 상태'],
  techniques: ['경계값 분석'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_037 = defineCase({
  tcId: 'MDA-FN-COMPOSE-037',
  name: '[새 게시물] 화면 [투표 옵션 추가] 버튼 2회 선택 시 투표 옵션 입력칸이 4개 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; [투표 추가] 켬 상태; 투표 옵션 2개 상태'],
  techniques: ['경계값 분석'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_038 = defineCase({
  tcId: 'MDA-FN-COMPOSE-038',
  name: '[새 게시물] 화면 옵션 4개 상태에서 [투표 옵션 추가] 버튼 선택 시 투표 옵션 입력칸이 4개로 유지된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; [투표 추가] 켬 상태; 투표 옵션 4개 상태'],
  techniques: ['경계값 분석'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-010',
  name: '글쓰기 — 투표를 붙여 옵션 수와 옵션 글자 수 규칙을 본다 후반',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_COMPOSE_021, FN_COMPOSE_022, FN_COMPOSE_037, FN_COMPOSE_038],
});

test(procedure, async ({ driver }) => {
  const 글쓰기 = new 글쓰기화면(driver);

  await test.cleanup('올린 글 없음 — 치울 것 없음', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_COMPOSE_021, async () => {
    await test.step('투표 옵션 2에 50자 입력', async () => {
      await 새게시물새로열기(driver);
      await 글쓰기.본문넣기('QA 투표');
      await 글쓰기.투표.켜기();
      await 글쓰기.투표.옵션넣기(1, '사과');
      await verify('[새 게시물] 화면 투표 옵션 1에 "사과"가 표시된다', await 글쓰기.투표.옵션읽기(1), '사과', { blocker: true });
      await 글쓰기.투표.옵션넣기(2, '가'.repeat(50));
      await verify('[게시] 버튼이 활성화된다', await 글쓰기.게시켜졌나(), true);
    });
  });

  await test.case(FN_COMPOSE_022, async () => {
    await test.step('투표 옵션 2에 51자 입력', async () => {
      await 새게시물새로열기(driver);
      await 글쓰기.본문넣기('QA 투표');
      await 글쓰기.투표.켜기();
      await 글쓰기.투표.옵션넣기(1, '사과');
      await verify('[새 게시물] 화면 투표 옵션 1에 "사과"가 표시된다', await 글쓰기.투표.옵션읽기(1), '사과', { blocker: true });
      await 글쓰기.투표.옵션넣기(2, '가'.repeat(51));
      const 게시켜짐 = await 글쓰기.게시켜졌나();
      const 오류테두리 = await 요소글자빨간가(driver, 투표옵션영역);
      await verify('[게시] 버튼은 활성화 상태로 남고 투표 옵션 2 입력칸이 오류 테두리로 표시된다', 게시켜짐 && 오류테두리, true);
    });
  });

  await test.case(FN_COMPOSE_037, async () => {
    await test.step('[투표 옵션 추가] 버튼 2회 선택', async () => {
      await 새게시물새로열기(driver);
      await 글쓰기.투표.켜기();
      await verify('[새 게시물] 화면에 투표 옵션 입력칸이 2개 표시된다', await 글쓰기.투표.옵션수(), 2, { blocker: true });
      await 글쓰기.투표.옵션추가누르기();
      await 글쓰기.투표.옵션추가누르기();
      await verify('투표 옵션 입력칸이 4개 표시된다', await 글쓰기.투표.옵션수(), 4);
    });
  });

  await test.case(FN_COMPOSE_038, async () => {
    await test.step('옵션 4개 상태에서 [투표 옵션 추가] 버튼 선택', async () => {
      await 새게시물새로열기(driver);
      await 글쓰기.투표.켜기();
      await 글쓰기.투표.옵션추가누르기();
      await 글쓰기.투표.옵션추가누르기();
      await verify('[새 게시물] 화면에 투표 옵션 입력칸이 4개 표시된다', await 글쓰기.투표.옵션수(), 4, { blocker: true });
      if (await 글쓰기.투표.옵션추가보이나()) await 글쓰기.투표.옵션추가누르기();
      await verify('투표 옵션 입력칸이 4개로 유지된다', await 글쓰기.투표.옵션수(), 4);
    });
  });
});
