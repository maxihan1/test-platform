import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 새게시물새로열기, 아래줄글자들읽기 } from './helpers/compose.helper.js';
import { 글쓰기화면 } from './pages/compose.page.js';

const FN_COMPOSE_061 = defineCase({
  tcId: 'MDA-FN-COMPOSE-061',
  name: '[새 게시물] 화면 본문 입력칸에 "@mi" 입력 시 자동 완성 줄이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸 비움 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const FN_COMPOSE_062 = defineCase({
  tcId: 'MDA-FN-COMPOSE-062',
  name: '[새 게시물] 화면 본문 입력칸에 "abc@mi" 입력 시 자동 완성 줄이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸 비움 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_063 = defineCase({
  tcId: 'MDA-FN-COMPOSE-063',
  name: '[새 게시물] 화면 본문 입력칸에 "@" 입력 시 자동 완성 줄이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸 비움 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_064 = defineCase({
  tcId: 'MDA-FN-COMPOSE-064',
  name: '[새 게시물] 화면 본문 입력칸에 "@minjun" 입력 시 자동 완성 줄에 "minjun_dev" 계정이 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸 비움 상태'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_065 = defineCase({
  tcId: 'MDA-FN-COMPOSE-065',
  name: '[새 게시물] 화면 본문 입력칸에 "@zzqqnone" 입력 시 "찾고자 하는 대상을 찾아보세요" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸 비움 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_066 = defineCase({
  tcId: 'MDA-FN-COMPOSE-066',
  name: '[새 게시물] 화면 본문 입력칸에 "#오늘" 입력 시 자동 완성 줄에 "#오늘의사진" 해시태그가 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸 비움 상태'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_067 = defineCase({
  tcId: 'MDA-FN-COMPOSE-067',
  name: '[새 게시물] 화면 본문 입력칸에 ":" 와 서버 사용자 지정 이모지 이름 앞 2글자 입력 시 자동 완성 줄에 사용자 지정 이모지가 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸 비움 상태'],
  params: z.object({
    이모지이름: z.string().min(2).describe('서버 사용자 지정 이모지 이름 — 시드 jiho_cafe 글에 쓰인 이모지').default('seed_coffee'),
  }),
  expected: null,
});

const FN_COMPOSE_068 = defineCase({
  tcId: 'MDA-FN-COMPOSE-068',
  name: '[새 게시물] 화면 본문 입력칸에 ":zzqq" 입력 시 "이모지 찾아보기" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸 비움 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-013',
  name: '글쓰기 — 본문에 @ · # · : 를 입력해 자동 완성 줄을 띄워 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_COMPOSE_061, FN_COMPOSE_062, FN_COMPOSE_063, FN_COMPOSE_064, FN_COMPOSE_065, FN_COMPOSE_066, FN_COMPOSE_067, FN_COMPOSE_068],
});

test(procedure, async ({ driver }) => {
  const 글쓰기 = new 글쓰기화면(driver);

  await test.cleanup('올린 글 없음 — 치울 것 없음', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_COMPOSE_061, async () => {
    await test.step('본문 입력칸에 "@mi" 입력', async () => {
      await 새게시물새로열기(driver);
      await verify('[새 게시물] 화면 남은 글자 수가 500으로 표시된다', await 글쓰기.남은글자읽기(), '500', { blocker: true });
      await 글쓰기.본문넣기('@mi');
      await verify('멘션 자동 완성 줄이 노출된다', await 글쓰기.자동완성보이나(), true);
    });
    await test.step('본문 입력칸에 "#카" 입력', async () => {
      await 글쓰기.본문비우기();
      await 글쓰기.본문넣기('#카');
      await verify('해시태그 자동 완성 줄이 노출된다', await 글쓰기.자동완성보이나(), true);
    });
    await test.step('본문 입력칸에 ":q" 입력', async () => {
      await 글쓰기.본문비우기();
      await 글쓰기.본문넣기(':q');
      await verify('에모지 자동 완성 줄이 노출된다', await 글쓰기.자동완성보이나(), true);
    });
  });

  await test.case(FN_COMPOSE_062, async () => {
    await test.step('본문 입력칸에 "abc@mi" 입력', async () => {
      await 새게시물새로열기(driver);
      await verify('[새 게시물] 화면 남은 글자 수가 500으로 표시된다', await 글쓰기.남은글자읽기(), '500', { blocker: true });
      await 글쓰기.본문넣기('abc@mi');
      await verify('자동 완성 줄이 노출되지 않는다', await 글쓰기.자동완성보이나(3_000), false);
    });
  });

  await test.case(FN_COMPOSE_063, async () => {
    await test.step('본문 입력칸에 "@" 입력', async () => {
      await 새게시물새로열기(driver);
      await verify('[새 게시물] 화면 남은 글자 수가 500으로 표시된다', await 글쓰기.남은글자읽기(), '500', { blocker: true });
      await 글쓰기.본문넣기('@');
      await verify('멘션 자동 완성 줄이 노출되지 않는다', await 글쓰기.자동완성보이나(3_000), false);
    });
    await test.step('본문 입력칸에 "#" 입력', async () => {
      await 글쓰기.본문비우기();
      await 글쓰기.본문넣기('#');
      await verify('해시태그 자동 완성 줄이 노출되지 않는다', await 글쓰기.자동완성보이나(3_000), false);
    });
    await test.step('본문 입력칸에 ":" 입력', async () => {
      await 글쓰기.본문비우기();
      await 글쓰기.본문넣기(':');
      await verify('에모지 자동 완성 줄이 노출되지 않는다', await 글쓰기.자동완성보이나(3_000), false);
    });
  });

  await test.case(FN_COMPOSE_064, async () => {
    await test.step('본문 입력칸에 "@minjun" 입력', async () => {
      await 새게시물새로열기(driver);
      await verify('[새 게시물] 화면 남은 글자 수가 500으로 표시된다', await 글쓰기.남은글자읽기(), '500', { blocker: true });
      await 글쓰기.본문넣기('@minjun');
      await verify('자동 완성 줄에 "minjun_dev" 계정이 표시된다', (await 글쓰기.자동완성글들읽기(15_000)).some((글) => 글.includes('minjun_dev')), true);
    });
  });

  await test.case(FN_COMPOSE_065, async () => {
    await test.step('본문 입력칸에 "@zzqqnone" 입력', async () => {
      await 새게시물새로열기(driver);
      await verify('[새 게시물] 화면 남은 글자 수가 500으로 표시된다', await 글쓰기.남은글자읽기(), '500', { blocker: true });
      await 글쓰기.본문넣기('@zzqqnone');
      await verify('"찾고자 하는 대상을 찾아보세요" 문구가 노출된다', (await 아래줄글자들읽기(driver, 15_000)).includes('찾고자 하는 대상을 찾아보세요'), true);
    });
  });

  await test.case(FN_COMPOSE_066, async () => {
    await test.step('본문 입력칸에 "#오늘" 입력', async () => {
      await 새게시물새로열기(driver);
      await verify('[새 게시물] 화면 남은 글자 수가 500으로 표시된다', await 글쓰기.남은글자읽기(), '500', { blocker: true });
      await 글쓰기.본문넣기('#오늘');
      await verify('자동 완성 줄에 "#오늘의사진" 해시태그가 표시된다', (await 글쓰기.자동완성글들읽기(15_000)).some((글) => 글.includes('#오늘의사진')), true);
    });
  });

  await test.case(FN_COMPOSE_067, async ({ params: 입력 }) => {
    await test.step('본문 입력칸에 ":" 와 서버 사용자 지정 이모지 이름 앞 2글자 입력', async () => {
      await 새게시물새로열기(driver);
      await verify('[새 게시물] 화면 남은 글자 수가 500으로 표시된다', await 글쓰기.남은글자읽기(), '500', { blocker: true });
      await 글쓰기.본문넣기(`:${입력.이모지이름.slice(0, 2)}`);
      await verify('자동 완성 줄에 사용자 지정 이모지가 표시된다', (await 아래줄글자들읽기(driver, 15_000)).some((글) => 글.includes(입력.이모지이름)), true);
    });
  });

  await test.case(FN_COMPOSE_068, async () => {
    await test.step('본문 입력칸에 ":zzqq" 입력', async () => {
      await 새게시물새로열기(driver);
      await verify('[새 게시물] 화면 남은 글자 수가 500으로 표시된다', await 글쓰기.남은글자읽기(), '500', { blocker: true });
      await 글쓰기.본문넣기(':zzqq');
      await verify('"이모지 찾아보기" 문구가 노출된다', (await 아래줄글자들읽기(driver, 15_000)).includes('이모지 찾아보기'), true);
    });
  });
});
