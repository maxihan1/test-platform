import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 칸에넣고남은글자읽기, 새게시물새로열기 } from './helpers/compose.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 글쓰기화면 } from './pages/compose.page.js';
import { 홈화면 } from './pages/home.page.js';

const UI_COMPOSE_001 = defineCase({
  tcId: 'MDA-UI-COMPOSE-001',
  name: '[닫기] 버튼이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 홈 탭 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const UI_COMPOSE_005 = defineCase({
  tcId: 'MDA-UI-COMPOSE-005',
  name: '본문 입력칸에 "당신의 생각을 입력하거나 붙여넣으세요" 힌트가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_004 = defineCase({
  tcId: 'MDA-FN-COMPOSE-004',
  name: '[새 게시물] 화면 본문 입력칸에 "가나다라마" 입력 시 남은 글자 수가 495로 표시된다',
  platforms: ['android'],
  smoke: true,
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸 비움 상태'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_009 = defineCase({
  tcId: 'MDA-FN-COMPOSE-009',
  name: '[새 게시물] 화면 본문 입력칸에 "https://mastodon.maxihan.com/about/more/qa-url-length-check" 입력 시 남은 글자 수가 477로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸 비움 상태'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_010 = defineCase({
  tcId: 'MDA-FN-COMPOSE-010',
  name: '[새 게시물] 화면 본문 입력칸에 "@minjun_dev@mastodon.maxihan.com" 입력 시 남은 글자 수가 489로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸 비움 상태'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-001',
  name: '글쓰기 — 새 게시물 화면을 열어 모양을 보고 본문을 입력하며 남은 글자 수를 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_COMPOSE_001, UI_COMPOSE_005, FN_COMPOSE_004, FN_COMPOSE_009, FN_COMPOSE_010],
});

test(procedure, async ({ driver, params }) => {
  계정꺼내기(params.loginId, params.loginPassword);
  const 홈 = new 홈화면(driver);
  const 글쓰기 = new 글쓰기화면(driver);

  await test.cleanup('올린 글 없음 — 치울 것 없음', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_COMPOSE_001, async () => {
    await test.step('홈 탭 [새 게시물] 버튼 선택', async () => {
      await verify('[홈] 탭 화면이 노출된다', await 홈.떴나(), true, { blocker: true });
      await 글쓰기.홈에서열기();
      await verify('[닫기] 버튼이 노출된다', await 글쓰기.닫기보이나(), true);
      await verify('"새 게시물" 제목이 노출된다', await 글쓰기.제목읽기(), '새 게시물');
      await verify('[게시] 버튼이 노출된다', await 글쓰기.게시보이나(), true);
    });
  });

  await test.case(UI_COMPOSE_005, async () => {
    await test.step('[새 게시물] 화면 진입', async () => {
      await 새게시물새로열기(driver);
      await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await verify('본문 입력칸에 "당신의 생각을 입력하거나 붙여넣으세요" 힌트가 노출된다', await 글쓰기.본문힌트읽기(), '당신의 생각을 입력하거나 붙여넣으세요');
    });
  });

  await test.case(FN_COMPOSE_004, async () => {
    await test.step('본문 입력칸에 "가나다라마" 입력', async () => {
      await 새게시물새로열기(driver);
      await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await verify('남은 글자 수가 495로 표시된다', await 칸에넣고남은글자읽기(driver, '본문', '가나다라마'), '495');
    });
  });

  await test.case(FN_COMPOSE_009, async () => {
    await test.step('본문 입력칸에 "https://mastodon.maxihan.com/about/more/qa-url-length-check" 입력', async () => {
      await 새게시물새로열기(driver);
      await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await verify(
        '남은 글자 수가 477로 표시된다',
        await 칸에넣고남은글자읽기(driver, '본문', 'https://mastodon.maxihan.com/about/more/qa-url-length-check'),
        '477',
      );
    });
  });

  await test.case(FN_COMPOSE_010, async () => {
    await test.step('본문 입력칸에 "@minjun_dev@mastodon.maxihan.com" 입력', async () => {
      await 새게시물새로열기(driver);
      await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await verify('남은 글자 수가 489로 표시된다', await 칸에넣고남은글자읽기(driver, '본문', '@minjun_dev@mastodon.maxihan.com'), '489');
    });
  });
});
