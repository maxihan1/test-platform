import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정번호 } from './helpers/api.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PROFILE-012',
  name: 'hana_photo 프로필 화면 진입 시 [프로필 편집] 대신 [팔로우] 버튼 · 알림 벨 · [⋯]가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 프로필동작화면(page);

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await verify('hana_photo 계정이 있다', (await 계정번호(page, 'hana_photo')).length > 0, true, { blocker: true });
  });

  await test.step('hana_photo 프로필 화면 진입', async () => {
    await 화면.관계까지열기('hana_photo');
    const 편집 = await verify('[프로필 편집] 버튼이 노출되지 않는다', await 화면.프로필편집.isVisible(), false);
    const 팔로우 = await verify('[팔로우] 버튼이 노출된다', await 화면.팔로우버튼들.first().isVisible(), true);
    const 벨 = await verify('알림 벨이 노출된다', await 화면.알림벨.isVisible(), true);
    const 메뉴 = await verify('[⋯] 버튼이 노출된다', await 화면.메뉴.isVisible(), true);
    await verify('[프로필 편집] 대신 [팔로우] 버튼 · 알림 벨 · [⋯]가 노출된다', 편집 && 팔로우 && 벨 && 메뉴, true);
  });
});
