import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 새웹훅화면 } from './pages/webhook-new.page.js';
import { 웹훅화면 } from './pages/webhooks.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-WEBHOOK-004',
  name: '[엔드포인트 URL]에 "not a url" 입력 · 이벤트 1개 체크 후 저장 시 "올바른 URL이 아닙니다" 오류가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 새 웹훅 화면'],
  techniques: ['동등 분할'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    주소: z.string().min(1).describe('엔드포인트 URL — URL 형식이 아닌 글').default('not a url'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 새웹훅 = new 새웹훅화면(page);
  const 목록 = new 웹훅화면(page);
  const 주소 = params.주소;

  try {
    await test.step('엔드포인트 추가 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 새웹훅.열기();
      await verify('[새 웹훅] 화면 제목이 노출된다', (await 새웹훅.틀.제목.textContent())?.trim() ?? '', '새 웹훅', { blocker: true });
    });

    await test.step('[엔드포인트 URL]에 "not a url" 입력 · 이벤트 1개 체크 후 저장', async () => {
      await 새웹훅.입력(주소, 'account.created');
      await 새웹훅.제출();
      await verify('"올바른 URL이 아닙니다" 오류가 노출된다', await 새웹훅.올바른URL아님오류.isVisible(), true);
    });
  } finally {
    await 목록.웹훅지우기(주소);
  }
});
