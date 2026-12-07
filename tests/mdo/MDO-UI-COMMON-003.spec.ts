import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정목록화면 } from './pages/accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-COMMON-003',
  name: '계정 목록 필터가 선택 목록 형태로 노출된다',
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
    const 위치 = await verify('[위치] 필터가 선택 목록으로 노출된다', await 화면.위치선택.isVisible(), true);
    const 관리 = await verify('[관리] 필터가 선택 목록으로 노출된다', await 화면.관리선택.isVisible(), true);
    const 역할 = await verify('[역할] 필터가 선택 목록으로 노출된다', await 화면.역할선택.isVisible(), true);
    const 정렬 = await verify('[정렬] 필터가 선택 목록으로 노출된다', await 화면.정렬선택.isVisible(), true);
    await verify('계정 목록 필터가 선택 목록 형태로 노출된다', 위치 && 관리 && 역할 && 정렬, true);
  });
});
