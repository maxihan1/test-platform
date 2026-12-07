import type { Page } from '@playwright/test';
import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정조치하기, 계정지우기 } from './helpers/admin-api.helper.js';
import { 새창로그인, 확인된계정만들기 } from './helpers/account-prep.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름, type 만든계정 } from './helpers/signup.helper.js';
import { 웹홈화면계정 } from './pages/web-home-accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACTION-020',
  name: '공개 범위 [공개]로 글 작성 시 게시된 글의 공개 범위가 [조용한 공개]로 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['제한된 신규 로컬 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  let 계정: 만든계정 | undefined;
  let 창: Page | undefined;
  let 홈: 웹홈화면계정 | undefined;
  const 글 = `자동 테스트 글 ${고유이름('t')}`;
  try {
    await test.step('제한된 신규 로컬 계정 로그인', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 확인된계정만들기(page);
      await 계정조치하기(page, 계정.번호, 'silence');
      창 = await 새창로그인(page, 계정.이메일, 계정.암호);
      홈 = new 웹홈화면계정(창);
      await 홈.열기();
      await verify('글쓰기 칸이 노출된다', await 홈.글칸.isVisible(), true, { blocker: true });
    });

    await test.step('공개 범위 [공개]로 글 작성', async () => {
      await 홈?.글쓰기(글);
      await verify('게시된 글의 공개 범위가 [조용한 공개]로 표시된다', (await 홈?.공개범위표시(글, '조용한 공개').first().isVisible()) ?? false, true);
    });
  } finally {
    if (창 !== undefined) await 창.context().close();
    if (계정 !== undefined) await 계정지우기(page, 계정.번호);
  }
});
