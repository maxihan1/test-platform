import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PROFILE-031',
  name: '팔로우하지 않은 hana_photo 프로필 [⋯] 메뉴 선택 시 [리스트에 추가…] 항목이 노출되지 않는다',
  precondition: ['신규 가입 계정 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 프로필동작화면(page);

  await test.step('신규 가입 계정으로 로그인 후 hana_photo 프로필 진입', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await 화면.관계까지열기('hana_photo');
    await verify('hana_photo 를 팔로우하지 않아 [팔로우] 버튼이 노출된다', await 화면.팔로우.isVisible(), true, { blocker: true });
  });

  await test.step('팔로우하지 않은 hana_photo 프로필 [⋯] 메뉴 선택', async () => {
    await 화면.메뉴열기();
    await verify('[리스트에 추가…] 항목이 노출되지 않는다', await 화면.메뉴항목('리스트에 추가…').isVisible(), false);
  });
});
