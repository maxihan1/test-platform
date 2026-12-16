import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 새게시물새로열기 } from './helpers/compose.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 글쓰기화면 } from './pages/compose.page.js';
import { 홈화면 } from './pages/home.page.js';

const FN_COMPOSE_099 = defineCase({
  tcId: 'MDA-FN-COMPOSE-099',
  name: '[새 게시물] 화면 옵션 2 손잡이를 옵션 1 위로 끌기 시 첫 번째 투표 옵션에 "배"가 표시된다',
  platforms: ['android'],
  precondition: ['[새 게시물] 화면', '[투표 추가] 켬 상태', '투표 옵션 1에 "사과" 입력 상태', '투표 옵션 2에 "배" 입력 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    옵션1: z.string().min(1).describe('투표 옵션 1에 넣을 글 — 옵션 2와 다른 글').default('사과'),
    옵션2: z.string().min(1).describe('투표 옵션 2에 넣을 글 — 옵션 1과 다른 글').default('배'),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-209',
  name: '글쓰기 — 투표 옵션 손잡이를 끌어 순서를 바꾼다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_COMPOSE_099],
});

test(procedure, async ({ driver, params }) => {
  계정꺼내기(params.loginId, params.loginPassword);
  const 글쓰기 = new 글쓰기화면(driver);

  await test.cleanup('올린 글 없음 — 쓰던 투표는 게시하지 않는다', async () => undefined);

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    await verify('일반 회원 로그인 상태', await new 홈화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(FN_COMPOSE_099, async ({ params: 입력 }) => {
    await test.step('[투표 추가] 켜고 투표 옵션 1 · 2 입력', async () => {
      await 새게시물새로열기(driver);
      await verify('[새 게시물] 화면', await 글쓰기.떴나(), true, { blocker: true });
      await 글쓰기.투표.켜기();
      await verify('[투표 추가] 켬 상태', await 글쓰기.투표.떴나(), true, { blocker: true });
      await 글쓰기.투표.옵션넣기(1, 입력.옵션1);
      await 글쓰기.투표.옵션넣기(2, 입력.옵션2);
      await verify('투표 옵션 1에 "사과" 입력 상태', await 글쓰기.투표.옵션읽기(1), 입력.옵션1, { blocker: true });
      await verify('투표 옵션 2에 "배" 입력 상태', await 글쓰기.투표.옵션읽기(2), 입력.옵션2, { blocker: true });
    });
    await test.step('옵션 2 손잡이를 옵션 1 위로 끌기', async () => {
      await 글쓰기.투표.옵션끌기(2, 1);
      await verify('첫 번째 투표 옵션에 "배"가 표시된다', await 글쓰기.투표.옵션읽기(1), 입력.옵션2);
    });
  });
});
