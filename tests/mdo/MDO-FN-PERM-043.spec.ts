import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정상세화면 } from './pages/account-detail-nav-perm.page.js';
import { 계정목록권한화면 } from './pages/accounts-nav-perm.page.js';
import { 역할목록화면 } from './pages/roles.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-PERM-043',
  name: 'Admin 계정 상세 화면 진입 시 우선순위가 높은 계정이라 Moderator 에게 [경고] · [제한] · [정지] 버튼이 노출되지 않는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Moderator 계정 로그인 상태 · Admin 역할 계정'],
  techniques: ['동등 분할'],
  params: z.object({
    modId: z.string().describe('Moderator 아이디').optional().meta({ secret: true, account: '중재자' }),
    modPassword: z.string().describe('Moderator 비밀번호').optional().meta({ secret: true, account: '중재자' }),
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
  }),
});

test(spec, async ({ page, params }) => {
  const 역할 = new 역할목록화면(page);
  const 목록 = new 계정목록권한화면(page);
  const 화면 = new 계정상세화면(page);
  let 조건 = '';

  await test.step('Admin 역할 계정 목록 주소 조회', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 역할.열기();
    조건 = (await 역할.사용자목록주소('Admin')).replace(계정목록권한화면.주소, '');
    await verify('Admin 역할 계정 목록 주소가 조회된다', 조건.startsWith('?'), true, { blocker: true });
  });

  await test.step('Admin 계정 상세 화면 진입', async () => {
    await 로그인하기(page, params.modId, params.modPassword);
    await 목록.열기(조건);
    const 아이디 = await 목록.하나뿐인계정열기();
    await 화면.그려질때까지(아이디);
    await verify('Admin 계정 상세 화면 제목이 노출된다', (await 화면.틀.제목.innerText()).trim(), 아이디, { blocker: true });
    const 경고 = await verify('[경고] 버튼이 노출되지 않는다', await 화면.버튼('경고').isVisible(), false);
    const 제한 = await verify('[제한] 버튼이 노출되지 않는다', await 화면.버튼('제한').isVisible(), false);
    const 정지 = await verify('[정지] 버튼이 노출되지 않는다', await 화면.버튼('정지').isVisible(), false);
    await verify('우선순위가 높은 계정이라 Moderator 에게 [경고] · [제한] · [정지] 버튼이 노출되지 않는다', 경고 && 제한 && 정지, true);
  });
});
