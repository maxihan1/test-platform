import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 내컬렉션들 } from './helpers/list-data.helper.js';
import { 컬렉션목록화면 } from './pages/collections.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COLLECT-001',
  name: '컬렉션 없는 계정의 내 컬렉션 목록 화면 진입 시 "좋아하는 계정을 남들에게 소개하세요" 문구와 [새 컬렉션] 버튼이 노출된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 목록 = new 컬렉션목록화면(page);
  let 사용자명 = '';

  await test.step('신규 가입 계정 로그인', async () => {
    사용자명 = (await 신규계정로그인(page, params.adminId, params.adminPassword)).사용자명;
    await verify('만든 컬렉션이 0건이다', (await 내컬렉션들(page)).length, 0, { blocker: true });
  });

  await test.step('내 컬렉션 목록 화면 진입', async () => {
    await 목록.열기(사용자명);
    const 문구 = await verify('"좋아하는 계정을 남들에게 소개하세요" 문구가 노출된다', await 목록.빈안내.isVisible(), true);
    const 버튼 = await verify('[새 컬렉션] 버튼이 노출된다', await 목록.새컬렉션.isVisible(), true);
    await verify('"좋아하는 계정을 남들에게 소개하세요" 문구와 [새 컬렉션] 버튼이 노출된다', 문구 && 버튼, true);
  });
});
