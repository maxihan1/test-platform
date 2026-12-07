import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 역할수정화면 } from './pages/role-edit.page.js';
import { 역할목록화면 } from './pages/roles.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-PERM-024',
  name: '[초대] 묶음만 노출되고 [사용자 초대] 체크박스가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    묶음들: z.string().describe('[기본 권한] 수정 화면의 권한 묶음 이름').default('초대'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 목록 = new 역할목록화면(page);
  const 화면 = new 역할수정화면(page);

  await test.step('[기본 권한] 수정 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 목록.열기();
    await 목록.수정열기('기본 권한');
    await verify('[기본 권한] 수정 화면 제목이 노출된다', (await 화면.틀.제목.innerText()).trim(), '기본 권한 역할 수정', { blocker: true });
    const 묶음 = await verify('[초대] 묶음만 노출된다', (await 화면.권한묶음이름들()).join(', '), expected.묶음들);
    const 초대 = await verify('[사용자 초대] 체크박스가 노출된다', await 화면.권한('사용자 초대').isVisible(), true);
    await verify('[초대] 묶음만 노출되고 [사용자 초대] 체크박스가 노출된다', 묶음 && 초대, true);
  });
});
