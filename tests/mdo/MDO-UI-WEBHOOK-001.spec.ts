import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 웹훅상세화면 } from './pages/webhook-detail.page.js';
import { 새웹훅화면 } from './pages/webhook-new.page.js';
import { 웹훅화면 } from './pages/webhooks.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-WEBHOOK-001',
  name: '웹훅 상세에 [상태] · [이벤트] · [비밀키 서명] 과 [비밀키 회전] 링크가 노출된다',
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

    await test.step('웹훅 화면 진입', async () => {
      await 목록.열기();
      await verify('케이스가 만든 웹훅 링크가 노출된다', await 목록.웹훅링크(주소).isVisible(), true, { blocker: true });
    });

    await test.step('그 웹훅 엔드포인트 URL 선택', async () => {
      const 상세 = new 웹훅상세화면(page);
      await 목록.웹훅열기(주소);
      const 상태 = await verify('웹훅 상세에 [상태] 항목이 노출된다', await 상세.상태.isVisible(), true);
      const 이벤트 = await verify('웹훅 상세에 [이벤트] 항목이 노출된다', await 상세.이벤트.isVisible(), true);
      const 서명 = await verify('웹훅 상세에 [비밀키 서명] 항목이 노출된다', await 상세.비밀키서명.isVisible(), true);
      const 회전 = await verify('[비밀키 회전] 링크가 노출된다', await 상세.비밀키회전.isVisible(), true);
      await verify('웹훅 상세에 [상태] · [이벤트] · [비밀키 서명] 과 [비밀키 회전] 링크가 노출된다', 상태 && 이벤트 && 서명 && 회전, true);
    });
  } finally {
    await 목록.웹훅지우기(주소);
  }
});
