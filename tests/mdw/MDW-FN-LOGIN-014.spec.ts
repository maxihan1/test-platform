import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import type { 새계정 } from './helpers/account.helper.js';
import { 신규계정만들기 } from './helpers/account-admin.helper.js';
import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 계정설정화면 } from './pages/account-edit.page.js';
import { 로그인화면 } from './pages/sign-in.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-LOGIN-014',
  name: '[로그인] 화면 승인 대기 계정으로 로그인 시 /auth/edit 화면에 "당신의 가입 신청은 스태프의 검사를 위해 대기 중입니다." 문구가 노출된다',
  precondition: ['이메일 확인을 마친 승인 대기 계정'],
  held: '보류 — 가입 승인 대기 계정을 만들려면 서버 가입 방식을 변경해야 한다',
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 로그인화면(page);
  const 계정설정 = new 계정설정화면(page);
  let 계정: 새계정 | undefined;

  await test.step('승인 대기 계정 만들기', async () => {
    계정 = await 신규계정만들기(page, params.adminId, params.adminPassword);
  });

  await test.step('[로그인] 화면 진입', async () => {
    await 한국어화면(page);
    await 화면.열기();
    await verify('[로그인] 화면이 노출된다', await 화면.로그인.isVisible(), true, { blocker: true });
  });

  await test.step('승인 대기 계정으로 로그인', async () => {
    if (!계정) throw new Error('승인 대기 계정이 없다');
    await 화면.로그인하고결과기다리기(계정.이메일, 계정.암호);
    const 떴다 = await 계정설정.제목.waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('/auth/edit 화면에 "당신의 가입 신청은 스태프의 검사를 위해 대기 중입니다." 문구가 노출된다', 떴다 && (await 계정설정.문구('당신의 가입 신청은 스태프의 검사를 위해 대기 중입니다. 시간이 조금 걸릴 수 있습니다. 가입 신청이 승인되면 이메일을 받게 됩니다.').isVisible()), true);
  });
});
