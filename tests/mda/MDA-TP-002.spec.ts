import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 칸에넣고남은글자읽기, 새게시물새로열기 } from './helpers/compose.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 글쓰기화면 } from './pages/compose.page.js';

const FN_COMPOSE_011 = defineCase({
  tcId: 'MDA-FN-COMPOSE-011',
  name: '[새 게시물] 화면 본문 입력칸에 이모지 1개 입력 시 남은 글자 수가 499로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸 비움 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const FN_COMPOSE_012 = defineCase({
  tcId: 'MDA-FN-COMPOSE-012',
  name: '[새 게시물] 화면 경고 입력칸에 "스포" 입력 시 남은 글자 수가 495로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸에 "가나다" 입력 상태; [열람 주의] 켬 상태'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_007 = defineCase({
  tcId: 'MDA-FN-COMPOSE-007',
  name: '[새 게시물] 화면 본문 입력칸에 500자 입력 시 [게시] 버튼이 활성화된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸 비움 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    본문: z.string().length(500).describe('넣을 글 — 500자').default('가'.repeat(500)),
  }),
  expected: null,
});

const FN_COMPOSE_008 = defineCase({
  tcId: 'MDA-FN-COMPOSE-008',
  name: '[새 게시물] 화면 본문 입력칸에 501자 입력 시 [게시] 버튼이 비활성화된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸 비움 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    본문: z.string().length(501).describe('넣을 글 — 501자').default('가'.repeat(501)),
  }),
  expected: null,
});

const FN_COMPOSE_016 = defineCase({
  tcId: 'MDA-FN-COMPOSE-016',
  name: '[새 게시물] 화면 본문 입력칸에 "QA 한도 이내 글" 입력 시 [게시] 버튼이 활성화된다',
  platforms: ['android'],
  smoke: true,
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸 비움 상태'],
  params: z.object({
    본문: z.string().min(1).max(500).describe('넣을 글 — 공백 아닌 글자가 든 500자 이하').default('QA 한도 이내 글'),
  }),
  expected: null,
});

const FN_COMPOSE_005 = defineCase({
  tcId: 'MDA-FN-COMPOSE-005',
  name: '[새 게시물] 화면 본문 입력칸에 510자 입력 시 남은 글자 수가 -10으로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸 비움 상태'],
  techniques: ['동등 분할'],
  held: '보류 — 글자 색과 넘친 글자 강조는 화면 요소 속성으로 읽히지 않는다. 남은 글자 수 "-10" 글자만 읽힌다 (해 본 것: 20261205103914004-글자색속성.json · 510자 입력 1번)',
  params: z.object({
    본문: z.string().length(510).describe('넣을 글 — 510자').default('가'.repeat(510)),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-002',
  name: '글쓰기 — 새 게시물 화면을 열어 모양을 보고 본문을 입력하며 남은 글자 수를 본다 후반',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_COMPOSE_011, FN_COMPOSE_012, FN_COMPOSE_007, FN_COMPOSE_008, FN_COMPOSE_016, FN_COMPOSE_005],
});

test(procedure, async ({ driver, params }) => {
  계정꺼내기(params.loginId, params.loginPassword);
  const 글쓰기 = new 글쓰기화면(driver);

  await test.cleanup('올린 글 없음 — 치울 것 없음', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_COMPOSE_011, async () => {
    await test.step('본문 입력칸에 이모지 1개 입력', async () => {
      await 새게시물새로열기(driver);
      await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await verify('남은 글자 수가 499로 표시된다', await 칸에넣고남은글자읽기(driver, '본문', '😀'), '499');
    });
  });

  await test.case(FN_COMPOSE_012, async () => {
    await test.step('경고 입력칸에 "스포" 입력', async () => {
      await 새게시물새로열기(driver);
      await 글쓰기.본문넣기('가나다');
      await 글쓰기.열람주의켜기();
      await verify('[새 게시물] 화면 경고 입력칸이 노출된다', (await 글쓰기.경고힌트읽기()) !== '', true, { blocker: true });
      await verify('남은 글자 수가 495로 표시된다', await 칸에넣고남은글자읽기(driver, '경고', '스포'), '495');
    });
  });

  await test.case(FN_COMPOSE_007, async ({ params: 입력 }) => {
    await test.step('본문 입력칸에 500자 입력', async () => {
      await 새게시물새로열기(driver);
      await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await 칸에넣고남은글자읽기(driver, '본문', 입력.본문);
      await verify('[게시] 버튼이 활성화된다', await 글쓰기.게시켜졌나(), true);
    });
  });

  await test.case(FN_COMPOSE_008, async ({ params: 입력 }) => {
    await test.step('본문 입력칸에 501자 입력', async () => {
      await 새게시물새로열기(driver);
      await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await 칸에넣고남은글자읽기(driver, '본문', 입력.본문);
      await verify('[게시] 버튼이 비활성화된다', await 글쓰기.게시켜졌나(), false);
    });
  });

  await test.case(FN_COMPOSE_016, async ({ params: 입력 }) => {
    await test.step('본문 입력칸에 "QA 한도 이내 글" 입력', async () => {
      await 새게시물새로열기(driver);
      await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await 칸에넣고남은글자읽기(driver, '본문', 입력.본문);
      await verify('[게시] 버튼이 활성화된다', await 글쓰기.게시켜졌나(), true);
    });
  });

  await test.case(FN_COMPOSE_005, async ({ params: 입력 }) => {
    await test.step('본문 입력칸에 510자 입력', async () => {
      await 새게시물새로열기(driver);
      await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await verify('남은 글자 수가 -10으로 표시된다', await 칸에넣고남은글자읽기(driver, '본문', 입력.본문), '-10');
      await verify('[게시] 버튼이 비활성화된다', await 글쓰기.게시켜졌나(), false);
      await verify('남은 글자 수가 빨간색으로 표시된다', '글자 색은 화면 요소 속성으로 안 읽힘', '빨간색');
      await verify('넘친 10자가 강조 표시된다', '강조 표시는 화면 요소 속성으로 안 읽힘', '강조 표시');
    });
  });
});
