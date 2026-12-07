import { defineCase, defineProcedure, test, verify, 폰에파일넣기 } from '@platform/kit';
import { 될때까지, 폰상태에서 } from '@platform/kit/parts';
import { z } from 'zod';

import { 새게시물새로열기, 첨부업로드끝날때까지, 파일로첨부하고토스트읽기 } from './helpers/compose.helper.js';
import { 사진선택기에서새사진여러장고르기 } from './helpers/post-history.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 글쓰기화면 } from './pages/compose.page.js';

const FN_COMPOSE_013 = defineCase({
  tcId: 'MDA-FN-COMPOSE-013',
  name: '[새 게시물] 화면 본문 비운 채 사진 1장 첨부 시 [게시] 버튼이 활성화된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸 비움 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const FN_COMPOSE_039 = defineCase({
  tcId: 'MDA-FN-COMPOSE-039',
  name: '[새 게시물] 화면 사진 1장 첨부 시 [투표 추가] 버튼이 비활성화된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸에 "QA 투표 잠금" 입력 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_025 = defineCase({
  tcId: 'MDA-FN-COMPOSE-025',
  name: '[새 게시물] 화면 사진 선택기에서 사진 4장 선택 시 첨부 조각이 4개 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 디바이스에 png 사진 5장'],
  held: '보류 — 3번 수정해 실행해도 같은 줄로 Fail(첨부 조각이 4개 표시된다) (해 본 것: 20261206031758216-글쓰기-투표-첨부-c.json · 투표 옵션 손잡이 끌기 2번 · 사진 첨부 1번)',
  techniques: ['경계값 분석'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_026 = defineCase({
  tcId: 'MDA-FN-COMPOSE-026',
  name: '[새 게시물] 화면 사진 선택기에서 사진 5장 선택 시 "4개의 미디어를 초과해서 첨부할 수 없습니다" 토스트가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 디바이스에 png 사진 5장'],
  held: '보류 — 디바이스 실행 4회 내내 Fail(사진 선택기에 5번째 사진이 안 보인다) — 시스템 사진 선택기가 4장에서 더 선택하지 못하게 막는다 (해 본 것: 20261206031758216-글쓰기-투표-첨부-c.json · 사진 첨부 1번)',
  techniques: ['경계값 분석'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_036 = defineCase({
  tcId: 'MDA-FN-COMPOSE-036',
  name: '[새 게시물] 화면 사진 4장 첨부 상태에서 사진 1장 추가 첨부 시 "4개의 미디어를 초과해서 첨부할 수 없습니다" 토스트가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 사진 4장 첨부 상태'],
  held: '보류 — 디바이스 실행 내내 Fail(사진 선택기에서 파일을 선택한 뒤 앱으로 돌아오지 않았다) (해 본 것: 20261206031758216-글쓰기-투표-첨부-c.json · 사진 첨부 1번)',
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_006 = defineCase({
  tcId: 'MDA-FN-COMPOSE-006',
  name: '[새 게시물] 화면 네트워크 끊김 구간에서 영상 1개 첨부 시 첨부 조각에 "업로드 실패" 문구와 [재시도] 버튼이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 디바이스에 mp4 영상 1개'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-006',
  name: '글쓰기 — 사진과 영상을 붙여 업로드 상태와 첨부 한도를 본다 후반',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_COMPOSE_013, FN_COMPOSE_039, FN_COMPOSE_006, FN_COMPOSE_036, FN_COMPOSE_026, FN_COMPOSE_025],
});

test(procedure, async ({ driver, params }) => {
  계정꺼내기(params.loginId, params.loginPassword);
  const 글쓰기 = new 글쓰기화면(driver);

  await test.cleanup('올린 글 없음 — 폰에 넣은 파일은 케이스마다 지움', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_COMPOSE_013, async () => {
    const 사진 = await 폰에파일넣기(driver, '사진');
    try {
      await test.step('본문 비운 채 사진 1장 첨부', async () => {
        await 새게시물새로열기(driver);
        await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
        await 글쓰기.첨부.파일로첨부(사진.이름);
        await 첨부업로드끝날때까지(driver, 1);
        await verify('[게시] 버튼이 활성화된다', await 글쓰기.게시켜졌나(), true);
      });
    } finally {
      await 사진.지우기();
    }
  });

  await test.case(FN_COMPOSE_039, async () => {
    const 사진 = await 폰에파일넣기(driver, '사진');
    try {
      await test.step('사진 1장 첨부', async () => {
        await 새게시물새로열기(driver);
        await 글쓰기.본문넣기('QA 투표 잠금');
        await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
        await 글쓰기.첨부.파일로첨부(사진.이름);
        await 글쓰기.첨부.조각기다리기(1);
        await verify('[투표 추가] 버튼이 비활성화된다', await 글쓰기.도구버튼켜졌나('투표 추가'), false);
      });
    } finally {
      await 사진.지우기();
    }
  });

  await test.case(FN_COMPOSE_006, async () => {
    const 영상 = await 폰에파일넣기(driver, '영상');
    try {
      await test.step('[새 게시물] 화면 진입', async () => {
        await 새게시물새로열기(driver);
        await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      });
      await test.step('네트워크 끊김 구간에서 영상 1개 첨부', async () => {
        await 폰상태에서(driver, { 네트워크: '끊김' }, async () => {
          await 글쓰기.첨부.파일로첨부(영상.이름);
          await verify('[새 게시물] 화면 첨부 조각 1개가 노출된다', await 글쓰기.첨부.조각기다리기(1), true, { blocker: true });
          await verify(
            '첨부 조각에 "업로드 실패" 문구가 노출된다',
            await 될때까지(driver, async () => (await 글쓰기.첨부.제목들읽기()).includes('업로드 실패'), 60_000),
            true,
          );
          await verify('첨부 조각에 [재시도] 버튼이 노출된다', await 글쓰기.첨부.재시도보이나(), true);
        });
      });
    } finally {
      await 영상.지우기();
    }
  });

  await test.case(FN_COMPOSE_036, async () => {
    const 사진들 = [
      await 폰에파일넣기(driver, '사진'),
      await 폰에파일넣기(driver, '사진'),
      await 폰에파일넣기(driver, '사진'),
      await 폰에파일넣기(driver, '사진'),
      await 폰에파일넣기(driver, '사진'),
    ];
    try {
      await test.step('사진 4장 첨부 상태에서 사진 1장 추가 첨부', async () => {
        await 새게시물새로열기(driver);
        for (const 사진 of 사진들.slice(0, 4)) await 글쓰기.첨부.파일로첨부(사진.이름);
        await verify('[새 게시물] 화면 첨부 조각 4개가 노출된다', await 글쓰기.첨부.조각기다리기(4), true, { blocker: true });
        await verify(
          '"4개의 미디어를 초과해서 첨부할 수 없습니다" 토스트가 노출된다',
          await 파일로첨부하고토스트읽기(driver, 사진들[4]?.이름 ?? ''),
          '4개의 미디어를 초과해서 첨부할 수 없습니다',
        );
      });
    } finally {
      for (const 사진 of 사진들) await 사진.지우기();
    }
  });

  await test.case(FN_COMPOSE_026, async () => {
    const 사진들 = [
      await 폰에파일넣기(driver, '사진'),
      await 폰에파일넣기(driver, '사진'),
      await 폰에파일넣기(driver, '사진'),
      await 폰에파일넣기(driver, '사진'),
      await 폰에파일넣기(driver, '사진'),
    ];
    try {
      await test.step('사진 선택기에서 사진 5장 선택', async () => {
        await 새게시물새로열기(driver);
        await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
        await 글쓰기.첨부.사진선택기열기();
        await 사진선택기에서새사진여러장고르기(driver, 5);
        await verify('"4개의 미디어를 초과해서 첨부할 수 없습니다" 토스트가 노출된다', await 글쓰기.토스트읽기(), '4개의 미디어를 초과해서 첨부할 수 없습니다');
      });
    } finally {
      for (const 사진 of 사진들) await 사진.지우기();
    }
  });

  await test.case(FN_COMPOSE_025, async () => {
    const 사진들 = [
      await 폰에파일넣기(driver, '사진'),
      await 폰에파일넣기(driver, '사진'),
      await 폰에파일넣기(driver, '사진'),
      await 폰에파일넣기(driver, '사진'),
      await 폰에파일넣기(driver, '사진'),
    ];
    try {
      await test.step('사진 선택기에서 사진 4장 선택', async () => {
        await 새게시물새로열기(driver);
        await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
        await 글쓰기.첨부.사진선택기열기();
        await 사진선택기에서새사진여러장고르기(driver, 4);
        await 글쓰기.첨부.조각기다리기(4);
        await verify('첨부 조각이 4개 표시된다', await 글쓰기.첨부.조각수(), 4);
      });
    } finally {
      for (const 사진 of 사진들) await 사진.지우기();
    }
  });
});
