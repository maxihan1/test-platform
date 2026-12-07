import type { Page } from '@playwright/test';
import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정지우기 } from './helpers/admin-api.helper.js';
import { 새창로그인, 확인된계정만들기 } from './helpers/account-prep.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { type 만든계정 } from './helpers/signup.helper.js';
import { 웹프로필화면계정 } from './pages/web-profile-accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACTION-018',
  name: '잠기지 않은 계정 qa_user2 프로필에서 [팔로우] 선택 시 팔로우 요청 없이 바로 팔로우 상태로 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['제한 없는 신규 로컬 계정 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    대상아이디: z.string().min(1).describe('qa_user2 계정 아이디 — 역할 없고 이메일이 확인된 로컬 계정').default('qa_user2'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  let 계정: 만든계정 | undefined;
  let 창: Page | undefined;
  let 프로필: 웹프로필화면계정 | undefined;
  try {
    await test.step('제한 없는 신규 로컬 계정 로그인', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 확인된계정만들기(page);
      창 = await 새창로그인(page, 계정.이메일, 계정.암호);
      프로필 = new 웹프로필화면계정(창);
      await 프로필.열기(params.대상아이디);
      await verify('qa_user2 프로필에 [팔로우] 버튼이 노출된다', await 프로필.팔로우.isVisible(), true, { blocker: true });
    });

    await test.step('잠기지 않은 계정 qa_user2 프로필에서 [팔로우] 선택', async () => {
      await 프로필?.팔로우누르기();
      await verify('팔로우 요청 없이 바로 팔로우 상태로 표시된다', (await 프로필?.언팔로우.isVisible()) ?? false, true);
    });
  } finally {
    if (창 !== undefined) await 창.context().close();
    if (계정 !== undefined) await 계정지우기(page, 계정.번호);
  }
});
