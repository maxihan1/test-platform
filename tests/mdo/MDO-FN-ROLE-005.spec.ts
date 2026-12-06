import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 역할추가화면 } from './pages/role-new.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ROLE-005',
  name: '역할 추가 화면 진입 시 권한 체크박스가 [초대] · [이메일] · [중재] · [관리] · [데브옵스] · [특수] 묶음별로 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    묶음들: z.string().describe('권한 묶음 이름 차례').default('초대, 이메일, 중재, 관리, 데브옵스, 특수'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 역할추가화면(page);

  await test.step('역할 추가 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('역할 추가 화면 제목이 노출된다', (await 화면.틀.제목.innerText()).trim(), '역할 추가', { blocker: true });
    await verify('권한 체크박스가 [초대] · [이메일] · [중재] · [관리] · [데브옵스] · [특수] 묶음별로 노출된다', (await 화면.권한묶음이름들()).join(', '), expected.묶음들);
  });
});
