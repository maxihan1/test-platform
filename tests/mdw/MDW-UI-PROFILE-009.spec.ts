import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호, API } from './helpers/api.helper.js';
import { 역할로그인 } from './helpers/account-window.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-PROFILE-009',
  name: '"나를 팔로우" 배지만 노출되고 "서로 팔로우"는 노출되지 않는다',
  precondition: ['서로 팔로우하는 계정이 있는 두 번째 사용자 로그인 상태'],
  params: z.object({
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 프로필동작화면(page);
  let 맞팔로우 = '';

  await test.step('두 번째 사용자 로그인 후 맞팔로우 계정 찾기', async () => {
    await 역할로그인(page, params.user2Id, params.user2Password);
    for (const 후보 of ['hana_photo', 'minjun_dev', 'jiho_cafe', 'yuna_locked', 'qa_user1']) {
      const 번호 = await 계정번호(page, 후보);
      const 관계 = ((await API(page, 'GET', `/api/v1/accounts/relationships?id[]=${번호}`)) as { following: boolean; followed_by: boolean }[])[0];
      if (관계?.following && 관계.followed_by) {
        맞팔로우 = 후보;
        break;
      }
    }
    await verify('서로 팔로우하는 계정이 있다', 맞팔로우 !== '', true, { blocker: true });
  });

  await test.step('맞팔로우 계정 프로필 진입', async () => {
    await 화면.관계까지열기(맞팔로우);
    const 나를 = await verify('"나를 팔로우" 배지가 노출된다', await 화면.배지('나를 팔로우').isVisible(), true);
    const 서로 = await verify('"서로 팔로우" 배지가 노출되지 않는다', await 화면.배지('서로 팔로우').isVisible(), false);
    await verify('"나를 팔로우" 배지만 노출되고 "서로 팔로우"는 노출되지 않는다', 나를 && 서로, true);
  });
});
