import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 리스트수 } from './helpers/list-data.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-LIST-006',
  name: '"팔로우할까요?" 창과 [팔로우하고 리스트에 추가] 버튼이 노출된다',
  precondition: ['리스트가 있는 일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 프로필동작화면(page);

  await test.step('일반 회원 로그인 후 hana_photo 프로필 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 화면.관계까지열기('hana_photo');
    await verify('리스트가 1개 이상 있다', (await 리스트수(page, '')) > 0, true, { blocker: true });
  });

  await test.step('팔로우하지 않은 hana_photo [리스트에 추가…] 선택', async () => {
    await 화면.메뉴항목선택('리스트에 추가…');
    const 창 = await verify('"팔로우할까요?" 창이 노출된다', await 나타났나(화면.뜬창.글('팔로우할까요?')), true);
    const 버튼 = await verify('[팔로우하고 리스트에 추가] 버튼이 노출된다', await 화면.뜬창.버튼('팔로우하고 리스트에 추가').isVisible(), true);
    await verify('"팔로우할까요?" 창과 [팔로우하고 리스트에 추가] 버튼이 노출된다', 창 && 버튼, true);
  });
});
