import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';
import { 필터목록화면 } from './pages/filters.page.js';
import { 필터편집화면 } from './pages/filter-edit.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-FILTER-009',
  name: '필터 추가 화면 키워드 513자로 필터 저장 시 필터가 만들어지지 않고 키워드 칸 오류가 노출된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
    키워드길이: z.number().int().describe('키워드 글자 수 — 513자 이상').default(513),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 웹 = new 계정확인웹화면(page);
  const 편집 = new 필터편집화면(page);
  const 목록 = new 필터목록화면(page);
  const 제목 = 'MDW 키워드 경계';

  await test.step('신규 가입 계정으로 로그인', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await verify('신규 가입 계정으로 로그인된다', 웹.경로().startsWith('/auth/'), false, { blocker: true });
  });

  await test.step('필터 추가 화면 진입', async () => {
    await 편집.열기();
    await verify('필터 추가 화면이 노출된다', await 편집.저장.isVisible(), true, { blocker: true });
  });

  await test.step('키워드 513자로 필터 저장', async () => {
    await 편집.채우기({ 제목, 키워드: 'k'.repeat(params.키워드길이), 컨텍스트: ['홈 & 리스트'] });
    await 편집.저장만누르기();
    const 오류 = await 편집.칸오류있음(편집.키워드칸들.first());
    await 목록.열기();
    const 안됨 = await verify('필터 목록에 "필터가 없습니다." 문구가 노출된다', await 목록.문구('필터가 없습니다.').isVisible(), true);
    const 칸 = await verify('키워드 칸 오류가 노출된다', 오류, true);
    await verify('필터가 만들어지지 않고 키워드 칸 오류가 노출된다', 안됨 && 칸, true);
  });
});
