import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';
import { 필터목록화면 } from './pages/filters.page.js';
import { 필터편집화면 } from './pages/filter-edit.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-FILTER-013',
  name: '필터 추가 화면 제목 · 컨텍스트 · 키워드 입력 후 [새 필터 저장] 선택 시 필터 목록에 그 필터가 표시된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
    제목: z.string().describe('필터 제목 — 1~256자').default('MDW 새 필터'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 웹 = new 계정확인웹화면(page);
  const 편집 = new 필터편집화면(page);
  const 목록 = new 필터목록화면(page);

  await test.step('신규 가입 계정으로 로그인', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await verify('신규 가입 계정으로 로그인된다', 웹.경로().startsWith('/auth/'), false, { blocker: true });
  });

  await test.step('필터 추가 화면 진입', async () => {
    await 편집.열기();
    await verify('필터 추가 화면이 노출된다', await 편집.저장.isVisible(), true, { blocker: true });
  });

  await test.step('제목 · 컨텍스트 · 키워드 입력 후 [새 필터 저장] 선택', async () => {
    await 편집.채우기({ 제목: params.제목, 키워드: 'tcnew', 컨텍스트: ['홈 & 리스트'] });
    await 편집.저장만누르기();
    await 목록.열기();
    await verify('필터 목록에 그 필터가 표시된다', await 목록.필터(params.제목).isVisible(), true);
  });
});
