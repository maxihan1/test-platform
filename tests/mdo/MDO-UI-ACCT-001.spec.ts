import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정목록화면 } from './pages/accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-ACCT-001',
  name: '[위치] 선택 목록에 [모두] · [로컬] · [리모트] 선택지가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 계정목록화면(page);

  await test.step('계정 목록 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기('?origin=local');
    await verify('계정 목록 검색 버튼이 노출된다', await 화면.검색버튼.isVisible(), true, { blocker: true });
    const 선택지 = (await 화면.선택지들(화면.위치선택).allInnerTexts()).map((t) => t.trim());
    const 모두 = await verify('[위치] 선택 목록에 [모두] 선택지가 노출된다', 선택지.includes('모두'), true);
    const 로컬 = await verify('[위치] 선택 목록에 [로컬] 선택지가 노출된다', 선택지.includes('로컬'), true);
    const 리모트 = await verify('[위치] 선택 목록에 [리모트] 선택지가 노출된다', 선택지.includes('리모트'), true);
    await verify('[위치] 선택 목록에 [모두] · [로컬] · [리모트] 선택지가 노출된다', 모두 && 로컬 && 리모트, true);
  });
});
