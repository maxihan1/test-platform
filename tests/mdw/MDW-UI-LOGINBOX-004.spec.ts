import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 로그인안내창 } from './pages/login-box.page.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-LOGINBOX-004',
  name: '로그인 안내 창에 "님을 팔로우하려면 사용중인 마스토돈 서버 계정으로 로그인해야 합니다." 문구가 노출된다',
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 프로필 = new 프로필동작화면(page);
  const 안내창 = new 로그인안내창(page);

  await test.step('hana_photo 프로필 화면 진입', async () => {
    await 한국어화면(page);
    await 프로필.열기('hana_photo');
    await verify('[팔로우] 버튼이 노출된다', await 프로필.팔로우.isVisible(), true, { blocker: true });
  });

  await test.step('프로필 [팔로우] 버튼 선택', async () => {
    await 프로필.팔로우.click();
    const 떴다 = await 안내창.문구('님을 팔로우하려면 사용중인 마스토돈 서버 계정으로 로그인해야 합니다.').waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('로그인 안내 창에 "님을 팔로우하려면 사용중인 마스토돈 서버 계정으로 로그인해야 합니다." 문구가 노출된다', 떴다, true);
  });
});
