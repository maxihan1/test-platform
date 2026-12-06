import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 역할목록화면 } from './pages/roles.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-ROLE-002',
  name: '역할 카드가 [Owner] · [Admin] · [Moderator] 순으로 노출되고 사용자 수 · 권한 수 · [수정] 이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    차례: z.string().describe('기본 역할 카드 차례').default('Owner, Admin, Moderator'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 역할목록화면(page);

  await test.step('역할 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('역할 화면 제목이 노출된다', (await 화면.틀.제목.innerText()).trim(), '역할', { blocker: true });
    const 차례 = await verify('역할 카드가 [Owner] · [Admin] · [Moderator] 순으로 노출된다', (await 화면.역할이름들()).filter((이름) => ['Owner', 'Admin', 'Moderator'].includes(이름)).join(', '), expected.차례);
    const 확인1 = await verify('[Owner] 카드에 사용자 수가 노출된다', /\d+명의 사용자/.test(await 화면.카드글('Owner')), true);
    const 확인2 = await verify('[Owner] 카드에 권한 수가 노출된다', /\d+개의 권한/.test(await 화면.카드글('Owner')), true);
    const 확인3 = await verify('[Owner] 카드에 [수정] 이 노출된다', (await 화면.카드링크이름들('Owner')).includes('수정'), true);
    const 확인4 = await verify('[Admin] 카드에 사용자 수가 노출된다', /\d+명의 사용자/.test(await 화면.카드글('Admin')), true);
    const 확인5 = await verify('[Admin] 카드에 권한 수가 노출된다', /\d+개의 권한/.test(await 화면.카드글('Admin')), true);
    const 확인6 = await verify('[Admin] 카드에 [수정] 이 노출된다', (await 화면.카드링크이름들('Admin')).includes('수정'), true);
    const 확인7 = await verify('[Moderator] 카드에 사용자 수가 노출된다', /\d+명의 사용자/.test(await 화면.카드글('Moderator')), true);
    const 확인8 = await verify('[Moderator] 카드에 권한 수가 노출된다', /\d+개의 권한/.test(await 화면.카드글('Moderator')), true);
    const 확인9 = await verify('[Moderator] 카드에 [수정] 이 노출된다', (await 화면.카드링크이름들('Moderator')).includes('수정'), true);
    await verify('역할 카드가 [Owner] · [Admin] · [Moderator] 순으로 노출되고 사용자 수 · 권한 수 · [수정] 이 노출된다', 차례 && 확인1 && 확인2 && 확인3 && 확인4 && 확인5 && 확인6 && 확인7 && 확인8 && 확인9, true);
  });
});
