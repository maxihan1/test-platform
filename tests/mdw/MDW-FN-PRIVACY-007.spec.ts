import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 다른계정새창 } from './helpers/account-window.helper.js';
import { 글올리기, 글지우기 } from './helpers/api.helper.js';
import { 다시열며기다리기 } from './helpers/wait.helper.js';
import { 신규계정로그인 } from './helpers/account.helper.js';
import type { Page } from '@playwright/test';
import { 개인정보화면 } from './pages/privacy.page.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PRIVACY-007',
  name: '일반 회원으로 그 글 낱말 검색 시 검색 결과에 그 글이 표시되지 않는다',
  precondition: ['검색 포함을 끈 신규 가입 계정의 공개 글'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 웹 = new 계정확인웹화면(page);
  const 개인 = new 개인정보화면(page);
  const 낱말 = `tcsearch${Date.now().toString(36)}`;
  let 창: Page | undefined;
  let 대조번호 = '';

  try {
    await test.step('신규 가입 계정으로 로그인', async () => {
      await 신규계정로그인(page, params.adminId, params.adminPassword);
      await verify('신규 가입 계정으로 로그인된다', 웹.경로().startsWith('/auth/'), false, { blocker: true });
    });

    await test.step('검색 포함 끄기', async () => {
      await 개인.열기();
      await 개인.검색포함.uncheck();
      await 개인.저장하기();
      await verify('"공개 게시물을 검색 결과에 포함시키기"가 꺼진다', await 개인.켜짐(개인.검색포함), false, { blocker: true });
    });

    await test.step('공개 글 게시', async () => {
      const 글 = await 글올리기(page, `MDW-FN-PRIVACY-007 ${낱말}`);
      await verify('공개 글이 게시된다', 글.id.length > 0, true, { blocker: true });
    });

    await test.step('일반 회원으로 그 글 낱말 검색', async () => {
      창 = await 다른계정새창(page, params.userId, params.userPassword);
      const 회원 = new 계정확인웹화면(창);
      대조번호 = (await 글올리기(창, `MDW-FN-PRIVACY-007 대조 ${낱말}`)).id;
      const 대조보임 = await 다시열며기다리기(() => 회원.검색(낱말), 회원.글들.글(`MDW-FN-PRIVACY-007 대조 ${낱말}`).상자, 12);
      await verify('일반 회원이 쓴 대조 글이 검색 결과에 표시된다', 대조보임, true, { blocker: true });
      await verify('검색 결과에 그 글이 표시되지 않는다', await 회원.검색결과에글보임(낱말), false);
    });
  } finally {
    if (창) {
      if (대조번호) await 글지우기(창, 대조번호);
      await 창.context().close();
    }
  }
});
