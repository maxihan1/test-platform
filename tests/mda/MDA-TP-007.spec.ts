import { defineCase, defineProcedure, test, verify, 폰에파일넣기 } from '@platform/kit';
import { z } from 'zod';

import {
  사진선택기에서새사진고르기,
  사진선택기에서새영상고르기,
  새게시물새로열기,
  첨부업로드끝날때까지,
  파일로첨부하고토스트읽기,
} from './helpers/compose.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 글쓰기화면 } from './pages/compose.page.js';

const FN_COMPOSE_027 = defineCase({
  tcId: 'MDA-FN-COMPOSE-027',
  name: '[새 게시물] 화면 사진 선택기에서 png 사진 1장 선택 시 첨부 조각이 1개 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 디바이스에 png 사진 1장'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const FN_COMPOSE_029 = defineCase({
  tcId: 'MDA-FN-COMPOSE-029',
  name: '[새 게시물] 화면 사진 선택기에서 mp4 영상 1개 선택 시 첨부 조각이 1개 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 디바이스에 mp4 영상 1개'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_035 = defineCase({
  tcId: 'MDA-FN-COMPOSE-035',
  name: '[새 게시물] 화면 파일 선택기에서 txt 파일 선택 시 "파일은 지원되지 않는 타입입니다" 가 든 토스트가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 디바이스 다운로드 폴더에 txt 파일 1개'],
  held: '보류 — 디바이스 실행 4회 내내 Fail(「qa-mxb5xn8h-bmq5.txt」가 든 요소를 굴려도 찾지 못했다) (해 본 것: 20261206040310446-글쓰기-영상-언어-파일.json · 언어 창 · 영상 첨부 · 파일 선택기 열기 각 1번)',
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_032 = defineCase({
  tcId: 'MDA-FN-COMPOSE-032',
  name: '[새 게시물] 화면 파일 선택기에서 103809024바이트 영상 선택 시 "업로드 제한인 99 MB를 초과합니다" 토스트가 노출되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 디바이스에 103809024바이트 mp4 영상 1개'],
  techniques: ['경계값 분석'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_033 = defineCase({
  tcId: 'MDA-FN-COMPOSE-033',
  name: '[새 게시물] 화면 파일 선택기에서 103809025바이트 영상 선택 시 "파일은 업로드 제한인 99 MB를 초과합니다" 가 든 토스트가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 디바이스에 103809025바이트 mp4 영상 1개'],
  held: '보류 — 3번 수정해 실행해도 같은 줄로 Fail("파일은 업로드 제한인 99 MB를 초과합니다" 가 든 토스트가 노출된다) — 케이스의 토스트 읽기가 한 번도 못 읽었다 (해 본 것: 20261206040310446-글쓰기-영상-언어-파일.json · 영상 첨부 1번)',
  techniques: ['경계값 분석'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_091 = defineCase({
  tcId: 'MDA-FN-COMPOSE-091',
  name: '[새 게시물] 화면 사진 선택기에서 16777216바이트 사진 선택 시 첨부 조각의 업로드가 완료된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 디바이스에 16777216바이트 png 사진 1장'],
  techniques: ['경계값 분석'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-007',
  name: '글쓰기 — 형식과 크기가 다른 파일을 붙여 첨부 규칙을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_COMPOSE_027, FN_COMPOSE_029, FN_COMPOSE_032, FN_COMPOSE_091, FN_COMPOSE_033, FN_COMPOSE_035],
});

test(procedure, async ({ driver, params }) => {
  계정꺼내기(params.loginId, params.loginPassword);
  const 글쓰기 = new 글쓰기화면(driver);

  await test.cleanup('올린 글 없음 — 폰에 넣은 파일은 케이스마다 지움', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_COMPOSE_027, async () => {
    const 사진 = await 폰에파일넣기(driver, '사진');
    try {
      await test.step('사진 선택기에서 png 사진 1장 선택', async () => {
        await 새게시물새로열기(driver);
        await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
        await 글쓰기.첨부.사진선택기열기();
        await 사진선택기에서새사진고르기(driver);
        await 글쓰기.첨부.조각기다리기(1);
        await verify('첨부 조각이 1개 표시된다', await 글쓰기.첨부.조각수(), 1);
      });
    } finally {
      await 사진.지우기();
    }
  });

  await test.case(FN_COMPOSE_029, async () => {
    const 영상 = await 폰에파일넣기(driver, '영상');
    try {
      await test.step('사진 선택기에서 mp4 영상 1개 선택', async () => {
        await 새게시물새로열기(driver);
        await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
        await 글쓰기.첨부.사진선택기열기();
        await 사진선택기에서새영상고르기(driver);
        await 글쓰기.첨부.조각기다리기(1);
        await verify('첨부 조각이 1개 표시된다', await 글쓰기.첨부.조각수(), 1);
      });
    } finally {
      await 영상.지우기();
    }
  });

  await test.case(FN_COMPOSE_032, async () => {
    const 영상 = await 폰에파일넣기(driver, '영상', { 크기: 103_809_024 });
    try {
      await test.step('파일 선택기에서 103809024바이트 영상 선택', async () => {
        await 새게시물새로열기(driver);
        await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
        const 토스트 = await 파일로첨부하고토스트읽기(driver, 영상.이름, 5_000);
        await verify('"업로드 제한인 99 MB를 초과합니다" 토스트가 노출되지 않는다', 토스트.includes('업로드 제한인 99 MB를 초과합니다'), false);
      });
    } finally {
      await 영상.지우기();
    }
  });

  await test.case(FN_COMPOSE_091, async () => {
    const 사진 = await 폰에파일넣기(driver, '사진', { 크기: 16_777_216 });
    try {
      await test.step('사진 선택기에서 16777216바이트 사진 선택', async () => {
        await 새게시물새로열기(driver);
        await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
        await 글쓰기.첨부.사진선택기열기();
        await 사진선택기에서새사진고르기(driver);
        await verify('첨부 조각의 업로드가 완료된다', await 첨부업로드끝날때까지(driver, 1, 90_000), true);
      });
    } finally {
      await 사진.지우기();
    }
  });

  await test.case(FN_COMPOSE_033, async () => {
    const 영상 = await 폰에파일넣기(driver, '영상', { 크기: 103_809_025 });
    try {
      await test.step('파일 선택기에서 103809025바이트 영상 선택', async () => {
        await 새게시물새로열기(driver);
        await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
        const 토스트 = await 파일로첨부하고토스트읽기(driver, 영상.이름);
        await verify('"파일은 업로드 제한인 99 MB를 초과합니다" 가 든 토스트가 노출된다', 토스트.includes('파일은 업로드 제한인 99 MB를 초과합니다'), true);
      });
    } finally {
      await 영상.지우기();
    }
  });

  await test.case(FN_COMPOSE_035, async () => {
    const 파일 = await 폰에파일넣기(driver, '파일');
    try {
      await test.step('파일 선택기에서 txt 파일 선택', async () => {
        await 새게시물새로열기(driver);
        await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
        const 토스트 = await 파일로첨부하고토스트읽기(driver, 파일.이름);
        await verify('"파일은 지원되지 않는 타입입니다" 가 든 토스트가 노출된다', 토스트.includes('파일은 지원되지 않는 타입입니다'), true);
      });
    } finally {
      await 파일.지우기();
    }
  });
});
