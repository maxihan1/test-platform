import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 관계바꾸기 } from './helpers/profile-data.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PROFILE-013',
  name: 'hana_photo 프로필 알림 벨 선택 시 알림 벨이 켜진 상태로 변경된다',
  precondition: ['hana_photo 를 팔로우한 신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 프로필동작화면(page);

  await test.step('신규 가입 계정 로그인 후 hana_photo 팔로우', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await 관계바꾸기(page, 'hana_photo', 'follow');
  });

  await test.step('hana_photo 팔로우 확인', async () => {
    await 화면.관계까지열기('hana_photo');
    await verify('알림 벨이 노출된다', await 나타났나(화면.알림벨), true, { blocker: true });
  });

  await test.step('hana_photo 프로필 알림 벨 선택', async () => {
    await 화면.관계버튼누르기(화면.알림벨);
    await verify('알림 벨이 켜진 상태로 변경된다', await 나타났나(화면.알림벨켜짐), true);
  });
});
