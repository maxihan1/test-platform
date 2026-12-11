import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';
import { 초대화면 } from './pages/invites.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-INVITE-002',
  name: '초대 줄 [비활성화] 선택 시 그 링크 줄에 "만료됨"이 표시되고 [비활성화]가 사라진다',
  precondition: ['초대 링크가 있는 신규 가입 계정 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 웹 = new 계정확인웹화면(page);
  const 화면 = new 초대화면(page);
  let 링크 = '';

  await test.step('신규 가입 계정으로 로그인', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await verify('신규 가입 계정으로 로그인된다', 웹.경로().startsWith('/auth/'), false, { blocker: true });
  });

  await test.step('초대 링크 만들기', async () => {
    await 화면.열기();
    링크 = await 화면.새초대만들기();
    await verify('초대 목록에 그 링크가 표시된다', await 화면.줄(링크).isVisible(), true, { blocker: true });
  });

  await test.step('초대 줄 [비활성화] 선택', async () => {
    await 화면.하나뿐인초대비활성화();
    const 만료됨 = (await 화면.줄(링크).innerText()).includes('만료됨');
    const 비활성화남음 = await 화면.줄비활성화(링크).count();
    await verify('그 링크 줄에 "만료됨"이 표시되고 [비활성화]가 사라진다', 만료됨 && 비활성화남음 === 0, true);
  });
});
