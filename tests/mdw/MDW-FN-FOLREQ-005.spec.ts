import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { API } from './helpers/api.helper.js';
import { 팔로우요청화면 } from './pages/follow-requests.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-FOLREQ-005',
  name: '잠기지 않은 계정의 [팔로우 요청] 화면 진입 시 "사용자님의 계정이 잠금 상태는 아니지만, mastodon.maxihan.com 관리자는 사용자님이 직접 이 계정들의 팔로우 요청을 검토하기를 원하실 수 있다고 판단했습니다." 문구가 노출된다',
  precondition: ['잠기지 않았고 팔로우 요청이 있는 일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 요청 = new 팔로우요청화면(page);

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    const 나 = (await API(page, 'GET', '/api/v1/accounts/verify_credentials')) as { locked: boolean };
    await verify('일반 회원 계정이 잠기지 않은 상태로 확인된다', 나.locked, false, { blocker: true });
  });

  await test.step('[팔로우 요청] 화면 진입', async () => {
    await 요청.열기();
    await verify('"사용자님의 계정이 잠금 상태는 아니지만, mastodon.maxihan.com 관리자는 사용자님이 직접 이 계정들의 팔로우 요청을 검토하기를 원하실 수 있다고 판단했습니다." 문구가 노출된다', await 요청.문구('사용자님의 계정이 잠금 상태는 아니지만, mastodon.maxihan.com 관리자는 사용자님이 직접 이 계정들의 팔로우 요청을 검토하기를 원하실 수 있다고 판단했습니다.').isVisible(), true);
  });
});
