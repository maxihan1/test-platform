import type { Page } from '@playwright/test';
import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 새창열기 } from './helpers/account-prep.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 계정번호찾기, 계정지우기, 이메일도메인차단만들기, 이메일도메인차단번호찾기, 이메일도메인차단지우기 } from './helpers/admin-api.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 차단된이메일도메인화면 } from './pages/email-domain-blocks.page.js';
import { 가입화면 } from './pages/sign-up-reports-fed.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-BLOCK-009',
  name: '"@mastodon.maxihan.com" 이메일로 가입 시도 시 가입되지 않고 가입 화면에 오류가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · mastodon.maxihan.com 이메일 도메인 차단'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 목록 = new 차단된이메일도메인화면(page);
  const 아이디 = 고유이름('rfsu');
  const 암호 = `Rf-${고유이름('p')}-9!`;
  let 만든차단: string | null = null;
  let 가입쪽: Page | undefined;

  try {
    await test.step('mastodon.maxihan.com 이메일 도메인 차단 준비', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      if ((await 이메일도메인차단번호찾기(page, 'mastodon.maxihan.com')) === null) 만든차단 = await 이메일도메인차단만들기(page, 'mastodon.maxihan.com');
      await 목록.열기();
      await verify('mastodon.maxihan.com 차단 행이 노출된다', await 목록.도메인링크('mastodon.maxihan.com').isVisible(), true, { blocker: true });
    });

    await test.step('"@mastodon.maxihan.com" 이메일로 가입 시도', async () => {
      가입쪽 = await 새창열기(page);
      const 가입 = new 가입화면(가입쪽);
      await 가입.열기();
      await 가입.가입하기(아이디, `${아이디}@mastodon.maxihan.com`, 암호);
      const 오류 = await verify('가입 화면에 오류가 노출된다', await 가입.오류있나(), true);
      const 안됨 = await verify('가입되지 않는다', await 계정번호찾기(page, 아이디).then(() => true, () => false), false);
      await verify('가입되지 않고 가입 화면에 오류가 노출된다', 안됨 && 오류, true);
    });
  } finally {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    const 남은계정 = await 계정번호찾기(page, 아이디).catch(() => null);
    if (남은계정 !== null) await 계정지우기(page, 남은계정);
    if (만든차단 !== null) await 이메일도메인차단지우기(page, 만든차단);
    await 가입쪽?.context().close();
  }
});
