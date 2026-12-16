import { defineCase, test, verify } from '@platform/kit';
import type { Locator } from '@playwright/test';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 검색화면 } from './pages/search.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-SEARCH-005',
  name: '검색 팝업 최근 검색 항목의 X 버튼 선택 시 "최근 검색 기록이 없습니다" 문구가 노출된다',
  precondition: ['최근 검색이 있는 신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
    검색어: z.string().min(1).describe('남길 검색어 — 영문 소문자로 된 낱말').default('hana'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 홈 = new 홈화면(page);
  const 검색 = new 검색화면(page);

  await test.step('신규 가입 계정으로 로그인 후 최근 검색 남기기', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await 홈.열기();
    await 검색.검색하기(params.검색어);
    await 검색.검색칸.fill('');
    await 검색.검색칸선택();
    await verify('최근 검색에 검색어가 표시된다', await 검색.최근검색(params.검색어).isVisible(), true, { blocker: true });
  });

  await test.step('검색 팝업 최근 검색 항목의 X 버튼 선택', async () => {
    await 최근검색삭제버튼(검색, params.검색어).click();
    const 떴다 = await 검색.최근검색없음.waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('"최근 검색 기록이 없습니다" 문구가 노출된다', 떴다, true);
  });
});

function 최근검색삭제버튼(검색: 검색화면, 검색어: string): Locator {
  return 검색.검색옵션.getByRole('button').filter({ hasText: 검색어 }).last().getByRole('button').first();
}
