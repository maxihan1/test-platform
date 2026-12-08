import { defineCase, defineProcedure, test, verify, 폰에파일넣기 } from '@platform/kit';
import { z } from 'zod';

import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 새게시물새로열기, 사진선택기에서새사진고르기, 업로드오류안내떴나 } from './helpers/compose.helper.js';
import { 글쓰기화면 } from './pages/compose.page.js';

const FN_COMPOSE_092 = defineCase({
  tcId: 'MDA-FN-COMPOSE-092',
  name: '[새 게시물] 화면 사진 선택기에서 16777217바이트 사진 선택 시 업로드 오류 안내가 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 디바이스에 16777217바이트 png 사진 1장'],
  techniques: ['경계값 분석'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const FN_COMPOSE_093 = defineCase({
  tcId: 'MDA-FN-COMPOSE-093',
  name: '[새 게시물] 화면 사진 선택기에서 20MB 사진 선택 시 업로드 오류 안내가 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 디바이스에 20MB png 사진 1장'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-008',
  name: '글쓰기 — 형식과 크기가 다른 파일을 붙여 첨부 규칙을 본다 후반',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_COMPOSE_092, FN_COMPOSE_093],
});

test(procedure, async ({ driver }) => {
  const 글쓰기 = new 글쓰기화면(driver);

  await test.cleanup('올린 글 없음 — 치울 것 없음', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_COMPOSE_092, async () => {
    await test.step('사진 선택기에서 16777217바이트 사진 선택', async () => {
      await 새게시물새로열기(driver);
      await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      const 사진 = await 폰에파일넣기(driver, '사진', { 크기: 16_777_217 });
      try {
        await 글쓰기.첨부.사진선택기열기();
        await 사진선택기에서새사진고르기(driver);
        await verify('업로드 오류 안내가 표시된다', await 업로드오류안내떴나(driver), true);
      } finally {
        await 사진.지우기();
      }
    });
  });

  await test.case(FN_COMPOSE_093, async () => {
    await test.step('사진 선택기에서 20MB 사진 선택', async () => {
      await 새게시물새로열기(driver);
      await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      const 사진 = await 폰에파일넣기(driver, '사진', { 크기: 20 * 1024 * 1024 });
      try {
        await 글쓰기.첨부.사진선택기열기();
        await 사진선택기에서새사진고르기(driver);
        await verify('업로드 오류 안내가 표시된다', await 업로드오류안내떴나(driver), true);
      } finally {
        await 사진.지우기();
      }
    });
  });
});
