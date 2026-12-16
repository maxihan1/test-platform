import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import type { 새계정 } from './helpers/account.helper.js';
import { 신규계정로그인 } from './helpers/account.helper.js';
import { 글올리기 } from './helpers/api.helper.js';
import { 개인정보화면 } from './pages/privacy.page.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PRIVACY-010',
  name: '"나를 발견하기 기능에서 추천" 켜고 저장 후 공개 글 게시하고 [프로필 책자] 진입 시 [프로필 책자]에 그 계정 카드가 표시된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 웹 = new 계정확인웹화면(page);
  const 개인 = new 개인정보화면(page);
  let 계정: 새계정 | undefined;

  await test.step('신규 가입 계정으로 로그인', async () => {
    계정 = await 신규계정로그인(page, params.adminId, params.adminPassword);
    await verify('신규 가입 계정으로 로그인된다', 웹.경로().startsWith('/auth/'), false, { blocker: true });
  });

  await test.step('"나를 발견하기 기능에서 추천" 켜고 저장 후 공개 글 게시하고 [프로필 책자] 진입', async () => {
    if (!계정) throw new Error('신규 가입 계정이 없다');
    await 개인.열기();
    await 개인.발견추천.check();
    await 개인.저장하기();
    await 글올리기(page, 'MDW-FN-PRIVACY-010 프로필 책자 활동 기록');
    await 웹.프로필책자열기();
    const 보임 = await 웹.프로필카드(계정.사용자명).waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('[프로필 책자]에 그 계정 카드가 표시된다', 보임, true);
  });
});
