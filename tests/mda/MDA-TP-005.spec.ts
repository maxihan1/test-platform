import { defineCase, defineProcedure, test, verify, 폰에파일넣기 } from '@platform/kit';
import { z } from 'zod';

import { 안드로이드버전 } from './helpers/app.helper.js';
import {
  미디어추가길게누르기,
  새게시물새로열기,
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
  cases: [UI_COMPOSE_014, FN_COMPOSE_041, FN_COMPOSE_017],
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
});
