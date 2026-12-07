import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 새웹훅화면 } from './pages/webhook-new.page.js';
import { 웹훅화면 } from './pages/webhooks.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-WEBHOOK-011',
  name: '"엔드포인트 URL"에 공백만 입력 후 [추가] 선택 시 입력한 엔드포인트 URL 의 웹훅이 만들어지지 않고 비웠을 때처럼 막힌다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 엔드포인트 추가 화면'],
  techniques: ['오류 추정'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 새웹훅 = new 새웹훅화면(page);
  const 목록 = new 웹훅화면(page);
  const 주소 = '   ';

  try {
    await test.step('엔드포인트 추가 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 새웹훅.열기();
      await verify('[새 웹훅] 화면 제목이 노출된다', (await 새웹훅.틀.제목.textContent())?.trim() ?? '', '새 웹훅', { blocker: true });
    });

    await test.step('"엔드포인트 URL"에 공백만 입력 후 [추가] 선택', async () => {
      await 새웹훅.입력('   ', 'account.created');
      await 새웹훅.제출();
      const 오류 = await verify('비웠을 때처럼 웹훅 오류가 노출된다', await 새웹훅.틀.알림.오류.isVisible(), true);
      const 없음 = await verify('입력한 엔드포인트 URL 의 웹훅이 만들어지지 않는다', (await 새웹훅.틀.제목.textContent())?.trim() ?? '', '새 웹훅');
      await verify('입력한 엔드포인트 URL 의 웹훅이 만들어지지 않고 비웠을 때처럼 막힌다', 오류 && 없음, true);
    });
  } finally {
    await 목록.웹훅지우기(주소);
  }
});
