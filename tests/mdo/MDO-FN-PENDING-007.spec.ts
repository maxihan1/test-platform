import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호찾기, 계정조치풀기, 계정지우기 } from './helpers/admin-api.helper.js';
import { 새창열기 } from './helpers/account-prep.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 로컬계정만들기, type 만든계정 } from './helpers/signup.helper.js';
import { 계정목록화면 } from './pages/accounts.page.js';
import { 가입화면계정 } from './pages/signup-accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-PENDING-007',
  name: '같은 아이디 · 이메일로 다시 가입 시 가입이 받아들여지고 이메일 확인 안내 화면이 노출된다',
  platforms: ['desktop'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 거부한 승인 대기 계정'],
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
    await test.step('승인 대기 계정 만들고 거부', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 로컬계정만들기(page, { 승인대기: true, 가입이유: '자동 테스트 가입' });
      await 계정조치풀기(page, 계정.번호, 'reject');
      await verify('거부한 계정이 계정 목록에서 사라진다', await 화면.사라질때까지(계정.아이디, 20_000), true, { blocker: true });
    });

    await test.step('같은 아이디 · 이메일로 다시 가입', async () => {
      const 창 = await 새창열기(page);
      try {
        const 가입 = new 가입화면계정(창);
        await 가입.열기();
        await 가입.가입하기(계정?.아이디 ?? '', 계정?.이메일 ?? '', 계정?.암호 ?? '');
        await verify('가입이 받아들여지고 이메일 확인 안내 화면이 노출된다', await 가입.확인안내.isVisible(), true);
      } finally {
        await 창.context().close();
      }
    });
  } finally {
    if (계정 !== undefined) {
      const 번호 = await 계정번호찾기(page, 계정.아이디).catch(() => null);
      if (번호 !== null) await 계정지우기(page, 번호);
    }
  }
});
