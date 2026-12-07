import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 계정번호 } from './helpers/api.helper.js';
import { 리스트만들기, 리스트구성원넣기 } from './helpers/list-data.helper.js';
import { 관계바꾸기 } from './helpers/profile-data.helper.js';
import { 홈화면 } from './pages/home.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-LIST-011',
  name: '구성원을 홈에서 숨기는 리스트에 hana_photo 추가 후 [홈] 진입 시 [홈]에 hana_photo 글이 표시되지 않는다',
  precondition: ['신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 홈 = new 홈화면(page);

  await test.step('신규 가입 계정 로그인 후 hana_photo 팔로우', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await 관계바꾸기(page, 'hana_photo', 'follow');
    await verify('hana_photo 를 팔로우한다', (await 계정번호(page, 'hana_photo')).length > 0, true, { blocker: true });
  });

  await test.step('구성원을 홈에서 숨기는 리스트에 hana_photo 추가 후 [홈] 진입', async () => {
    const 번호 = await 리스트만들기(page, 'MDW-FN-LIST-011 숨김', true);
    await 리스트구성원넣기(page, 번호, 'hana_photo');
    await 홈.열기();
    await 홈.목록그려질때까지();
    await verify('[홈]에 hana_photo 글이 표시되지 않는다', await 홈.글들.글('@hana_photo').상자.isVisible(), false);
  });
});
