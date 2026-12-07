import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { API } from './helpers/api.helper.js';
import { 필터만들기 } from './helpers/settings-data.helper.js';
import { 필터편집화면 } from './pages/filter-edit.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-FILTER-021',
  name: '필터 편집 화면 진입 시 만기 선택이 [1주]로 채워진다',
  precondition: ['만기 3일로 만든 필터가 있는 신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 편집 = new 필터편집화면(page);
  let 필터번호 = '';

  await test.step('신규 가입 계정으로 로그인 후 만기 3일 필터 만들기', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    필터번호 = await 필터만들기(page, 'MDW-FN-FILTER-021 필터', { 키워드: 'tcexpire', 동작: 'warn', 문맥: ['home'], 만료초: 3 * 24 * 60 * 60 });
    await verify('만기 3일 필터가 만들어진다', 필터번호 !== '', true, { blocker: true });
  });

  await test.step('필터 편집 화면 진입', async () => {
    await 편집.주소열기(`/filters/${필터번호}/edit`);
    const 채워진값 = await 편집.만기선택값();
    await 편집.저장하고결과기다리기();
    const 필터 = (await API(page, 'GET', `/api/v2/filters/${필터번호}`)) as { expires_at: string | null };
    const 남은일 = 필터.expires_at === null ? -1 : (Date.parse(필터.expires_at) - Date.now()) / 86_400_000;
    await verify('저장된 필터 만기가 1주 안팎이다', 남은일 >= 6 && 남은일 <= 7.01, true);
    await verify('만기 선택이 [1주]로 채워진다', 채워진값, '1주');
  });
});
