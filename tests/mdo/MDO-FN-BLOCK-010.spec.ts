import type { Page } from '@playwright/test';
import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 새창열기 } from './helpers/account-prep.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 계정번호찾기, 계정지우기, 이메일도메인차단번호찾기, 이메일도메인차단지우기 } from './helpers/admin-api.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 계정목록화면 } from './pages/accounts.page.js';
import { 새이메일도메인차단화면 } from './pages/email-domain-block-new.page.js';
import { 차단된이메일도메인화면 } from './pages/email-domain-blocks.page.js';
import { 가입화면 } from './pages/sign-up-reports-fed.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-BLOCK-010',
  name: '"@mastodon.maxihan.com" 이메일로 가입 시 그 계정이 계정 목록 [대기 중] 목록에 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · [승인을 통한 가입 허용] 켠 mastodon.maxihan.com 이메일 도메인 차단'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

async function 차단없어질때까지(page: Page, 도메인: string, 한도: number): Promise<string | null> {
  const 끝 = Date.now() + 한도;
  let 번호 = await 이메일도메인차단번호찾기(page, 도메인);
  while (번호 !== null && Date.now() < 끝) {
    await new Promise((다음) => setTimeout(다음, 1000));
    번호 = await 이메일도메인차단번호찾기(page, 도메인);
  }
  return 번호;
}

test(spec, async ({ page, params }) => {
  const 아이디 = 고유이름('rfsu');
  const 암호 = `Rf-${고유이름('p')}-9!`;
  let 만든차단: string | null = null;
  let 가입쪽: Page | undefined;
  const 추가 = new 새이메일도메인차단화면(page);
  const 계정목록 = new 계정목록화면(page);
  const 목록 = new 차단된이메일도메인화면(page);

  try {
    await test.step('승인을 통한 가입 허용 이메일 도메인 차단 생성', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      const 남은차단 = await 차단없어질때까지(page, 'mastodon.maxihan.com', 12_000);
      if (남은차단 !== null) await 이메일도메인차단지우기(page, 남은차단).catch(() => undefined);
      await 추가.열기();
      await 추가.검사하기('mastodon.maxihan.com', true);
      await 추가.추가하기();
      const 완료알림 = await 추가.틀.알림.글('이메일 도메인 차단 규칙을 생성했습니다').isVisible();
      만든차단 = await 이메일도메인차단번호찾기(page, 'mastodon.maxihan.com');
      await verify('이메일 도메인 차단 생성 완료 알림이 노출된다', 완료알림, true, { blocker: true });
      await 목록.열기();
      await verify('mastodon.maxihan.com 차단 행에 [승인을 통한 가입 허용] 표시가 노출된다', await 목록.승인허용표시('mastodon.maxihan.com').isVisible(), true, { blocker: true });
    });

    await test.step('"@mastodon.maxihan.com" 이메일로 가입', async () => {
      가입쪽 = await 새창열기(page);
      const 가입 = new 가입화면(가입쪽);
      await 가입.열기();
      await 가입.가입하기(아이디, `${아이디}@mastodon.maxihan.com`, 암호);
      await 계정목록.대기목록열기();
      await verify('그 계정이 계정 목록 [대기 중] 목록에 표시된다', await 계정목록.표.줄(`@${아이디}`).first().isVisible(), true);
    });
  } finally {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    const 남은계정 = await 계정번호찾기(page, 아이디).catch(() => null);
    if (남은계정 !== null) await 계정지우기(page, 남은계정);
    if (만든차단 !== null) await 이메일도메인차단지우기(page, 만든차단);
    await 가입쪽?.context().close();
  }
});
