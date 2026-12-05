import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 오류화면 } from './pages/error.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-ERROR-015',
  name: '없는 사용자명 프로필 주소 진입 시 404 화면 "찾으려는 페이지가 존재하지 않습니다."가 노출된다',
  precondition: ['비로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    사용자명: z.string().min(1).describe('없는 사용자명 — 가입되지 않은 영문 사용자명').default('tc_no_such_user_zz'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 오류화면(page);

  await test.step('없는 사용자명 프로필 주소 진입', async () => {
    await 한국어화면(page);
    const 상태 = await 화면.열기(`/@${params.사용자명}`);
    const 코드 = await verify('404 화면이 노출된다', 상태, 404);
    const 문구 = await verify('"찾으려는 페이지가 존재하지 않습니다."가 노출된다', await 화면.문구('찾으려는 페이지가 존재하지 않습니다.').isVisible(), true);
    await verify('404 화면 "찾으려는 페이지가 존재하지 않습니다."가 노출된다', 코드 && 문구, true);
  });
});
