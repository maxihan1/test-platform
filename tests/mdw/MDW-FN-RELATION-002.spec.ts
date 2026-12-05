import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호, API } from './helpers/api.helper.js';
import { 역할로그인 } from './helpers/account-window.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-RELATION-002',
  name: 'yuna_locked 팔로우가 승인된 상태에서 yuna_locked 프로필 진입 시 팔로워만 글이 표시된다',
  precondition: ['yuna_locked 팔로우가 승인된 두 번째 사용자 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 프로필동작화면(page);

  await test.step('두 번째 사용자 로그인', async () => {
    await 역할로그인(page, params.user2Id, params.user2Password);
    const 번호 = await 계정번호(page, 'yuna_locked');
    const 관계 = ((await API(page, 'GET', `/api/v1/accounts/relationships?id[]=${번호}`)) as { following: boolean }[])[0];
    await verify('yuna_locked 팔로우가 승인되어 있다', 관계?.following, true, { blocker: true });
  });

  await test.step('yuna_locked 프로필 진입', async () => {
    await 화면.열기('yuna_locked');
    await verify('팔로워만 글이 표시된다', await 화면.공개범위글있나('팔로워'), true);
  });
});
