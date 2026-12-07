import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정목록화면 } from './pages/accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-ACCT-004',
  name: '[정렬] 선택 목록에 [최신] · [최근 활동] 선택지가 노출되고 [최신]이 선택되어 있다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    기본정렬: z.string().describe('처음 선택된 정렬').default('최신'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 계정목록화면(page);

  await test.step('계정 목록 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기('?origin=local');
    await verify('계정 목록 검색 버튼이 노출된다', await 화면.검색버튼.isVisible(), true, { blocker: true });
    const 선택지 = (await 화면.선택지들(화면.정렬선택).allInnerTexts()).map((t) => t.trim());
    const 최신 = await verify('[정렬] 선택 목록에 [최신] 선택지가 노출된다', 선택지.includes('최신'), true);
    const 활동 = await verify('[정렬] 선택 목록에 [최근 활동] 선택지가 노출된다', 선택지.includes('최근 활동'), true);
    const 고름 = await verify('[정렬] 선택 목록에 [최신]이 선택되어 있다', await 화면.선택된글(화면.정렬선택), expected.기본정렬);
    await verify('[정렬] 선택 목록에 [최신] · [최근 활동] 선택지가 노출되고 [최신]이 선택되어 있다', 최신 && 활동 && 고름, true);
  });
});
