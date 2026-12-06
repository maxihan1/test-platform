import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정지우기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 로컬계정만들기, type 만든계정 } from './helpers/signup.helper.js';
import { 계정목록화면 } from './pages/accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-ACCT-029',
  name: '도구 줄에 [허가] · [거부] 버튼이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 승인 대기 계정 · 계정 목록 화면'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 계정목록화면(page);
  let 계정: 만든계정 | undefined;

  try {
    await test.step('승인 대기 계정 준비 후 계정 목록 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 로컬계정만들기(page, { 승인대기: true });
      await 화면.열기();
      await verify('계정 목록 검색 버튼이 노출된다', await 화면.검색버튼.isVisible(), true, { blocker: true });
    });

    await test.step('"/admin/accounts?origin=local" 주소 진입', async () => {
      await 화면.열기('?origin=local');
      await 화면.표.줄(`@${계정?.아이디 ?? ''}`).waitFor();
      const 허가 = await verify('도구 줄에 [허가] 버튼이 노출된다', await 화면.표.버튼('허가').isVisible(), true);
      const 거부 = await verify('도구 줄에 [거부] 버튼이 노출된다', await 화면.표.버튼('거부').isVisible(), true);
      await verify('도구 줄에 [허가] · [거부] 버튼이 노출된다', 허가 && 거부, true);
    });
  } finally {
    if (계정 !== undefined) await 계정지우기(page, 계정.번호);
  }
});
