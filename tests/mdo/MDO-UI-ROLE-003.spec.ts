import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 역할목록화면 } from './pages/roles.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-ROLE-003',
  name: '제목 오른쪽에 [역할 추가] 버튼이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
  }),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 역할목록화면(page);

  await test.step('역할 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('역할 화면 제목이 노출된다', (await 화면.틀.제목.innerText()).trim(), '역할', { blocker: true });
    const 버튼 = await verify('[역할 추가] 버튼이 노출된다', await 화면.역할추가.isVisible(), true);
    const 자리 = await verify('[역할 추가] 버튼이 제목 오른쪽에 있다', await 화면.오른쪽에있나(화면.틀.제목, 화면.역할추가), true);
    await verify('제목 오른쪽에 [역할 추가] 버튼이 노출된다', 버튼 && 자리, true);
  });
});
