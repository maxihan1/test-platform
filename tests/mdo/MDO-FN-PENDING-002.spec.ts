import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정지우기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 로컬계정만들기, type 만든계정 } from './helpers/signup.helper.js';
import { 계정목록화면 } from './pages/accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-PENDING-002',
  name: '계정 목록 [관리] 선택 목록에서 [대기 중 (N)] 선택 시 승인 대기 목록에 그 계정이 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 승인 대기 계정'],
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
    await test.step('승인 대기 계정 준비 후 계정 목록 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 로컬계정만들기(page, { 승인대기: true });
      await 화면.열기('?origin=local');
      await verify('[관리] 선택 목록이 노출된다', await 화면.관리선택.isVisible(), true, { blocker: true });
    });

    await test.step('계정 목록 [관리] 선택 목록에서 [대기 중 (N)] 선택', async () => {
      await 화면.관리고르기(/^대기 중 \(\d+\)$/);
      await verify('승인 대기 목록에 그 계정이 표시된다', await 화면.표.줄(`@${계정?.아이디 ?? ''}`).isVisible(), true);
    });
  } finally {
    if (계정 !== undefined) await 계정지우기(page, 계정.번호);
  }
});
