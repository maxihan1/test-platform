import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 지급화면 } from './pages/grants.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-GRANT-012',
  name: '지급 · 회수 화면 받는 캐릭터 50명 고른 상태에서 51번째 후보 선택 시 "받는 캐릭터는 50명까지입니다" 문구가 토스트로 노출된다',
  platforms: ['desktop', 'mobile'],
  techniques: ['경계값 분석'],
  held: '보류 — 캐릭터가 5명뿐이라 50 · 51명을 선택할 수 없다',
  precondition: ['받는 캐릭터 50명 고름'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
    검색어들: z.string().describe('받는 캐릭터 검색어 목록 — 쉼표로 나누고 모두 합쳐 캐릭터가 51명 이상 걸리는 글'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 지급화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.step('지급 · 회수 화면 진입', async () => {
    await 화면.열기();
    await verify('[지급 · 회수] 화면 제목이 노출된다', await 화면.제목.isVisible(), true, { blocker: true });
  });
  await test.step('받는 캐릭터 후보 50명 선택', async () => {
    await 화면.여럿고르기(params.검색어들.split(','), 50);
    await verify('받는 캐릭터 칩이 50개 표시된다', await 화면.칩들.count(), 50, { blocker: true });
  });
  await test.step('51번째 후보 선택', async () => {
    await 화면.안고른후보누르기(params.검색어들.split(','));
    await verify('"받는 캐릭터는 50명까지입니다" 문구가 토스트로 노출된다', await 화면.토스트글(), '받는 캐릭터는 50명까지입니다');
  });
});
