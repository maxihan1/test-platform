import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 지급화면 } from './pages/grants.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-GRANT-006',
  name: '지급 · 회수 화면 캐릭터 50명일 때 받는 캐릭터 칸에 모두 맞는 글자 입력 시 후보가 50개 노출된다',
  platforms: ['desktop', 'mobile'],
  techniques: ['경계값 분석'],
  held: '보류 — 캐릭터가 5명뿐이라 후보 50 · 51개를 만들 수 없다',
  precondition: ['캐릭터 50명'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
    검색어: z.string().describe('받는 캐릭터 검색어 — 캐릭터가 꼭 50명 걸리는 글'),
  }),
  expected: z.object({
    후보수: z.number().describe('노출되는 후보 수').default(50),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 지급화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.step('지급 · 회수 화면 진입', async () => {
    await 화면.열기();
    await verify('[지급 · 회수] 화면 제목이 노출된다', await 화면.제목.isVisible(), true, { blocker: true });
  });
  await test.step('받는 캐릭터 칸에 모두 맞는 글자 입력', async () => {
    await 화면.캐릭터검색(params.검색어);
    await verify('후보가 50개 노출된다', await 화면.후보들.count(), expected.후보수);
  });
});
