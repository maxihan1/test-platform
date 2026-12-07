import { defineCase, defineProcedure, test, verify, 폰에파일넣기 } from '@platform/kit';
import { z } from 'zod';

import { 안드로이드버전 } from './helpers/app.helper.js';
import {
  미디어추가길게누르기,
  사진선택기에서새영상고르기,
  새게시물새로열기,
  첨부부제기다리기,
  첨부업로드끝날때까지,
} from './helpers/compose.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 사진선택기떴나, 파일선택기떴나 } from './helpers/picker.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 글쓰기화면 } from './pages/compose.page.js';

const UI_COMPOSE_014 = defineCase({
  tcId: 'MDA-UI-COMPOSE-014',
  name: '파일 선택기 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const FN_COMPOSE_041 = defineCase({
  tcId: 'MDA-FN-COMPOSE-041',
  name: '[새 게시물] 화면 [미디어 추가] 버튼 선택 시 시스템 사진 선택기 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; Android 13 이상 디바이스; [새 게시물] 화면'],
  params: z.object({}),
  expected: null,
});

const UI_COMPOSE_009 = defineCase({
  tcId: 'MDA-UI-COMPOSE-009',
  name: '첨부 조각에 [대체 텍스트 추가] 버튼이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 디바이스에 10MB mp4 영상 1개'],
  held: '보류 — 디바이스 실행 4회 내내 Fail(첨부 조각에 "% 업로드됨" 이 든 진행 문구가 노출된다) (해 본 것: 20261206040310446-글쓰기-영상-언어-파일.json · 언어 창 · 영상 첨부 · 파일 선택기 열기 각 1번)',
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_018 = defineCase({
  tcId: 'MDA-FN-COMPOSE-018',
  name: '[새 게시물] 화면 사진 선택기에서 50MB 영상 1개 선택 시 업로드 중에 [게시] 버튼이 비활성화된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸에 "QA 업로드 중" 입력 상태; 디바이스에 50MB mp4 영상 1개'],
  held: '보류 — 3번 수정해 실행해도 같은 줄로 Fail(업로드 중에 [게시] 버튼이 비활성화된다) (해 본 것: 20261206031758216-글쓰기-투표-첨부-c.json · 투표 옵션 손잡이 끌기 2번 · 사진 첨부 1번)',
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_017 = defineCase({
  tcId: 'MDA-FN-COMPOSE-017',
  name: '[새 게시물] 화면 사진 1장 첨부 후 업로드 완료 대기 시 [게시] 버튼이 활성화된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸에 "QA 업로드 끝" 입력 상태'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-005',
  name: '글쓰기 — 사진과 영상을 붙여 업로드 상태와 첨부 한도를 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_COMPOSE_014, FN_COMPOSE_041, FN_COMPOSE_017, UI_COMPOSE_009, FN_COMPOSE_018],
});

test(procedure, async ({ driver, params }) => {
  계정꺼내기(params.loginId, params.loginPassword);
  const 글쓰기 = new 글쓰기화면(driver);

  await test.cleanup('올린 글 없음 — 폰에 넣은 파일은 케이스마다 지움', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_COMPOSE_014, async () => {
    await test.step('[미디어 추가] 버튼 길게 선택', async () => {
      await 새게시물새로열기(driver);
      await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await 미디어추가길게누르기(driver);
      await verify('파일 선택기 화면으로 이동한다', await 파일선택기떴나(driver), true);
    });
  });

  await test.case(FN_COMPOSE_041, async () => {
    await test.step('[미디어 추가] 버튼 선택', async () => {
      await verify('디바이스 Android 버전이 13 이상이다', (await 안드로이드버전(driver)) >= 13, true, { blocker: true });
      await 새게시물새로열기(driver);
      await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await 글쓰기.도구버튼누르기('미디어 추가');
      await verify('시스템 사진 선택기 화면으로 이동한다', await 사진선택기떴나(driver), true);
    });
  });

  await test.case(FN_COMPOSE_017, async () => {
    const 사진 = await 폰에파일넣기(driver, '사진');
    try {
      await test.step('사진 1장 첨부 후 업로드 완료 대기', async () => {
        await 새게시물새로열기(driver);
        await 글쓰기.본문넣기('QA 업로드 끝');
        await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
        await 글쓰기.첨부.파일로첨부(사진.이름);
        await 첨부업로드끝날때까지(driver, 1);
        await verify('[게시] 버튼이 활성화된다', await 글쓰기.게시켜졌나(), true);
      });
    } finally {
      await 사진.지우기();
    }
  });

  await test.case(UI_COMPOSE_009, async () => {
    const 영상 = await 폰에파일넣기(driver, '영상', { 크기: 10 * 1024 * 1024 });
    try {
      await test.step('사진 선택기에서 10MB 영상 1개 선택', async () => {
        await 새게시물새로열기(driver);
        await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
        await 글쓰기.첨부.사진선택기열기();
        await 사진선택기에서새영상고르기(driver);
        await 글쓰기.첨부.조각기다리기(1);
        await verify('첨부 조각에 [대체 텍스트 추가] 버튼이 노출된다', (await 글쓰기.첨부.제목들읽기()).includes('대체 텍스트 추가'), true);
        await verify('첨부 조각에 제거(X) 버튼이 노출된다', await 글쓰기.첨부.제거보이나(), true);
        await verify('첨부 조각에 "% 업로드됨" 이 든 진행 문구가 노출된다', await 첨부부제기다리기(driver, '% 업로드됨', 15_000), true);
        await verify('첨부 조각에 "처리 중…" 문구가 노출된다', await 첨부부제기다리기(driver, '처리 중…', 60_000), true);
      });
    } finally {
      await 영상.지우기();
    }
  });

  await test.case(FN_COMPOSE_018, async () => {
    const 영상 = await 폰에파일넣기(driver, '영상', { 크기: 50 * 1024 * 1024 });
    try {
      await test.step('사진 선택기에서 50MB 영상 1개 선택', async () => {
        await 새게시물새로열기(driver);
        await 글쓰기.본문넣기('QA 업로드 중');
        await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
        await 글쓰기.첨부.사진선택기열기();
        await 사진선택기에서새영상고르기(driver);
        await 첨부부제기다리기(driver, '업로드', 15_000);
        await verify('업로드 중에 [게시] 버튼이 비활성화된다', await 글쓰기.게시켜졌나(), false);
      });
    } finally {
      await 영상.지우기();
    }
  });
});
