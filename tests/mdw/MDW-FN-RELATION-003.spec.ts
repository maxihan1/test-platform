import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 계정번호, API } from './helpers/api.helper.js';
import { 관계바꾸기 } from './helpers/profile-data.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-RELATION-003',
  name: '두 번째 사용자를 차단한 상태에서 qa_user2 프로필 진입 시 팔로우 버튼이 노출되지 않는다',
  precondition: ['두 번째 사용자를 차단한 신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 프로필동작화면(page);

  await test.step('신규 가입 계정 로그인 후 qa_user2 차단', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await 관계바꾸기(page, 'qa_user2', 'block');
  });

  await test.step('qa_user2 차단 확인', async () => {
    const 번호 = await 계정번호(page, 'qa_user2');
    const 관계 = ((await API(page, 'GET', `/api/v1/accounts/relationships?id[]=${번호}`)) as { blocking: boolean }[])[0];
    await verify('qa_user2 차단 상태가 확인된다', 관계?.blocking, true, { blocker: true });
  });

  await test.step('qa_user2 프로필 진입', async () => {
    await 화면.관계까지열기('qa_user2');
    await 나타났나(화면.배지('차단함'));
    await verify('팔로우 버튼이 노출되지 않는다', await 화면.팔로우버튼들.first().isVisible(), false);
  });
});
