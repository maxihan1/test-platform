import { defineCase, defineProcedure, test, verify, 폰에파일넣기 } from '@platform/kit';
import { 될때까지, 폰상태에서 } from '@platform/kit/parts';
import { z } from 'zod';

import { 새게시물새로열기, 첨부업로드끝날때까지 } from './helpers/compose.helper.js';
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
  cases: [FN_COMPOSE_013, FN_COMPOSE_039, FN_COMPOSE_006],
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
});
