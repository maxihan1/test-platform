import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 웹훅상세화면 } from './pages/webhook-detail.page.js';
import { 새웹훅화면 } from './pages/webhook-new.page.js';
import { 웹훅화면 } from './pages/webhooks.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-WEBHOOK-010',
  name: '그 웹훅 상세 진입 시 [비밀키 서명]에 16진수 40자 비밀키가 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 웹훅'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 새웹훅 = new 새웹훅화면(page);
  const 목록 = new 웹훅화면(page);
  const 주소 = `https://${고유이름('hook')}.example.com/tc`;

  try {
    await test.step('웹훅 만들기', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 새웹훅.웹훅만들기(주소, 'account.created');
    });

    await test.step('그 웹훅 상세 진입', async () => {
      const 상세 = new 웹훅상세화면(page);
      await 목록.열기();
      await 상세.열기((await 목록.웹훅번호(주소)) ?? '');
      await verify('웹훅 상세에 [비밀키 서명] 항목이 노출된다', await 상세.비밀키서명.isVisible(), true, { blocker: true });
      await verify('[비밀키 서명]에 16진수 40자 비밀키가 표시된다', /^[0-9a-f]{40}$/.test(await 상세.비밀키()), true);
    });
  } finally {
    await 목록.웹훅지우기(주소);
  }
});
