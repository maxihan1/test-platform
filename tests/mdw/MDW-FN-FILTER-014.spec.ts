import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';
import { 필터목록화면 } from './pages/filters.page.js';
import { 필터편집화면 } from './pages/filter-edit.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-FILTER-014',
  name: '필터 추가 화면 필터 입력 후 [새 필터 저장] 빠르게 두 번 선택 시 같은 제목 필터가 1건만 만들어진다',
  precondition: ['신규 가입 계정 로그인 상태'],
  techniques: ['오류 추정'],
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
  const 제목 = 'MDW-FN-FILTER-014 한 번만';

  await test.step('신규 가입 계정으로 로그인', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await verify('신규 가입 계정으로 로그인된다', 웹.경로().startsWith('/auth/'), false, { blocker: true });
  });

  await test.step('필터 추가 화면 진입', async () => {
    await 편집.열기();
    await verify('필터 추가 화면이 노출된다', await 편집.저장.isVisible(), true, { blocker: true });
  });

  await test.step('필터 입력 후 [새 필터 저장] 빠르게 두 번 선택', async () => {
    await 편집.채우기({ 제목, 키워드: 'tcdup', 컨텍스트: ['홈 & 리스트'] });
    await 편집.저장두번누르고끝까지();
    await 목록.열기();
    await verify('같은 제목 필터가 1건만 만들어진다', await 목록.같은제목개수(제목), 1);
  });
});
