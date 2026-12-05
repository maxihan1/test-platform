import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PROFILE-023',
  name: '잠기지 않은 hana_photo 프로필 [팔로우] 선택 시 요청 없이 버튼이 [언팔로우]로 변경된다',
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

  await test.step('신규 가입 계정 로그인 후 hana_photo 프로필 진입', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await 화면.관계까지열기('hana_photo');
    await verify('[팔로우] 버튼이 노출된다', await 화면.팔로우.isVisible(), true, { blocker: true });
  });

  await test.step('잠기지 않은 hana_photo 프로필 [팔로우] 선택', async () => {
    await 화면.관계버튼누르기(화면.팔로우);
    await verify('요청 없이 버튼이 [언팔로우]로 변경된다', await 나타났나(화면.언팔로우), true);
  });
});
