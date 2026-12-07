import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';
import { 필터목록화면 } from './pages/filters.page.js';
import { 필터편집화면 } from './pages/filter-edit.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-FILTER-001',
  name: '필터 목록 [삭제] 선택 시 필터 목록에 그 필터가 표시되지 않는다',
  precondition: ['필터가 있는 신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 웹 = new 계정확인웹화면(page);
  const 편집 = new 필터편집화면(page);
  const 목록 = new 필터목록화면(page);
  const 제목 = 'MDW-FN-FILTER-001 지울 필터';

  await test.step('신규 가입 계정으로 로그인', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await verify('신규 가입 계정으로 로그인된다', 웹.경로().startsWith('/auth/'), false, { blocker: true });
  });

  await test.step('필터 만들기', async () => {
    await 편집.만들기({ 제목, 키워드: 'tcdelete', 컨텍스트: ['홈 & 리스트'] });
    await verify('만든 필터가 목록에 표시된다', await 목록.필터(제목).isVisible(), true, { blocker: true });
  });

  await test.step('필터 목록 [삭제] 선택', async () => {
    await 목록.하나뿐인필터삭제();
    await verify('필터 목록에 그 필터가 표시되지 않는다', await 목록.필터(제목).isVisible(), false);
  });
});
