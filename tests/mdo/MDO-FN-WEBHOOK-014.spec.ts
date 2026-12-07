import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 새웹훅화면 } from './pages/webhook-new.page.js';
import { 웹훅화면 } from './pages/webhooks.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-WEBHOOK-014',
  name: '[추가] 선택 후 뒤로 가기 시 입력한 엔드포인트 URL 의 웹훅이 두 번 처리되지 않고 1건만 남는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 엔드포인트 추가 화면 · 신규 엔드포인트 URL · 이벤트 1개 선택'],
  techniques: ['오류 추정'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    생긴수: z.number().describe('생긴 웹훅 수').default(1),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 새웹훅 = new 새웹훅화면(page);
  const 목록 = new 웹훅화면(page);
  const 주소 = `https://${고유이름('hook')}.example.com/tc`;

  try {
    await test.step('엔드포인트 추가 화면에서 신규 엔드포인트 URL · 이벤트 1개 선택', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 새웹훅.열기();
      await 새웹훅.입력(주소, 'account.created');
      await verify('[엔드포인트 URL] 입력칸에 신규 주소가 들어간다', await 새웹훅.주소칸.inputValue(), 주소, { blocker: true });
    });

    await test.step('[추가] 선택 후 뒤로 가기', async () => {
      await 새웹훅.제출후뒤로가기();
      await 목록.열기();
      await verify('입력한 엔드포인트 URL 의 웹훅이 두 번 처리되지 않고 1건만 남는다', await 목록.웹훅링크(주소).count(), expected.생긴수);
    });
  } finally {
    await 목록.웹훅지우기(주소);
  }
});
