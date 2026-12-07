import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정목록화면 } from './pages/accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-ACCT-003',
  name: '[역할] 선택 목록에 [전체] · [Moderator] · [Admin] · [Owner] 가 이 순서로 노출되고 [기본 권한]은 노출되지 않는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    차례: z.string().describe('역할 선택지 차례').default('전체, Moderator, Admin, Owner'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 계정목록화면(page);

  await test.step('계정 목록 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기('?origin=local');
    await verify('계정 목록 검색 버튼이 노출된다', await 화면.검색버튼.isVisible(), true, { blocker: true });
    const 선택지 = (await 화면.선택지들(화면.역할선택).allInnerTexts()).map((t) => t.trim());
    const 차례 = await verify('[역할] 선택 목록에 [전체] · [Moderator] · [Admin] · [Owner] 가 이 순서로 노출된다', 선택지.filter((t) => ['전체', 'Moderator', 'Admin', 'Owner'].includes(t)).join(', '), expected.차례);
    const 기본없음 = await verify('[역할] 선택 목록에 [기본 권한]이 노출되지 않는다', 선택지.includes('기본 권한'), false);
    await verify('[역할] 선택 목록에 [전체] · [Moderator] · [Admin] · [Owner] 가 이 순서로 노출되고 [기본 권한]은 노출되지 않는다', 차례 && 기본없음, true);
  });
});
