import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 새웹훅화면 } from './pages/webhook-new.page.js';
import { 웹훅화면 } from './pages/webhooks.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-WEBHOOK-008',
  name: '웹훅 화면 진입 시 그 웹훅 행에 엔드포인트 URL · "활성화됨" · "1개의 이벤트가 활성화되어 있습니다" · [엔드포인트 수정] · [삭제] 가 노출된다',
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
      const 줄 = await 목록.줄글(주소);
      const 주소보임 = await verify('그 웹훅 행에 엔드포인트 URL 이 노출된다', 줄.includes(주소), true);
      const 활성 = await verify('그 웹훅 행에 "활성화됨" 문구가 노출된다', 줄.includes('활성화됨'), true);
      const 이벤트 = await verify('그 웹훅 행에 "1개의 이벤트가 활성화되어 있습니다" 문구가 노출된다', 줄.includes('1개의 이벤트가 활성화되어 있습니다'), true);
      const 수정 = await verify('그 웹훅 행에 [엔드포인트 수정] 링크가 노출된다', 줄.includes('엔드포인트 수정'), true);
      const 삭제 = await verify('그 웹훅 행에 [삭제] 링크가 노출된다', 줄.includes('삭제'), true);
      await verify('그 웹훅 행에 엔드포인트 URL · "활성화됨" · "1개의 이벤트가 활성화되어 있습니다" · [엔드포인트 수정] · [삭제] 가 노출된다', 주소보임 && 활성 && 이벤트 && 수정 && 삭제, true);
    });
  } finally {
    await 목록.웹훅지우기(주소);
  }
});
