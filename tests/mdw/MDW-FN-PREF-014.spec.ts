import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import type { 다른계정글 } from './helpers/post-data.helper.js';
import { 다른계정글올리기, 다른계정정리 } from './helpers/post-data.helper.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';
import { 환경설정화면 } from './pages/preferences.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PREF-014',
  name: '[실시간 피드] 진입 시 두 번째 사용자가 게시한 영어 글이 표시된다',
  precondition: ['언어 필터링을 전부 해제한 신규 가입 계정 로그인 상태', '두 번째 사용자가 영어 공개 글을 게시한 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 웹 = new 계정확인웹화면(page);
  const 설정 = new 환경설정화면(page);
  const 머리 = 'MDW-FN-PREF-014';
  const 영어글 = `${머리} This English post checks the language filter`;
  let 남: 다른계정글 | undefined;

  try {
    await test.step('신규 가입 계정으로 로그인', async () => {
      await 신규계정로그인(page, params.adminId, params.adminPassword);
      await verify('신규 가입 계정으로 로그인된다', 웹.경로().startsWith('/auth/'), false, { blocker: true });
    });

    await test.step('언어 필터링 전부 해제', async () => {
      await 설정.열기('기타');
      await 설정.언어만남기기([]);
      await 설정.저장하기();
      await verify('언어 필터링이 전부 해제된다', await 설정.켜짐(설정.확인칸('한국어')), false, { blocker: true });
    });

    await test.step('두 번째 사용자 영어 공개 글 게시', async () => {
      남 = await 다른계정글올리기(page, params.user2Id, params.user2Password, 머리, 영어글, { language: 'en', visibility: 'public' });
    });

    await test.step('[실시간 피드] 진입', async () => {
      await 웹.실시간피드열고기다리기();
      await verify('두 번째 사용자가 게시한 영어 글이 표시된다', await 웹.실시간피드글기다리기(영어글), true);
    });
  } finally {
    await 다른계정정리(남);
  }
});
