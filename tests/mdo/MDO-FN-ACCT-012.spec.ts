import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정지우기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 로컬계정만들기, 고유이름, type 만든계정 } from './helpers/signup.helper.js';
import { 계정목록화면 } from './pages/accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACCT-012',
  name: '[대기 중] 목록 진입 시 승인 대기 행에 가입 이유 인용문이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 가입 이유 있는 승인 대기 계정'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 계정목록화면(page);
  let 계정: 만든계정 | undefined;
  const 이유 = `자동 테스트 가입 이유 ${고유이름('r')}`;

  try {
    await test.step('가입 이유 있는 승인 대기 계정 준비', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 로컬계정만들기(page, { 승인대기: true, 가입이유: 이유 });
      await verify('승인 대기 계정 번호가 만들어진다', 계정.번호 !== '', true, { blocker: true });
    });

    await test.step('[대기 중] 목록 진입', async () => {
      await 화면.대기목록열기();
      await verify('승인 대기 행에 가입 이유 인용문이 노출된다', await 화면.표.줄(이유).isVisible(), true);
    });
  } finally {
    if (계정 !== undefined) await 계정지우기(page, 계정.번호);
  }
});
