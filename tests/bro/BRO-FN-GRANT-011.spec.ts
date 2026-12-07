import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 지급화면 } from './pages/grants.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-GRANT-011',
  name: '지급 · 회수 화면 50번째 후보 선택 시 토스트 없이 칩이 50개 표시된다',
  platforms: ['desktop', 'mobile'],
  techniques: ['경계값 분석'],
  held: '보류 — 캐릭터가 5명뿐이라 50 · 51명을 선택할 수 없다',
  precondition: ['받는 캐릭터 49명 고름'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
    검색어들: z.string().describe('받는 캐릭터 검색어 목록 — 쉼표로 나누고 모두 합쳐 캐릭터가 50명 이상 걸리는 글'),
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
  await test.step('받는 캐릭터 후보 49명 선택', async () => {
    await 화면.여럿고르기(params.검색어들.split(','), 49);
    await verify('받는 캐릭터 칩이 49개 표시된다', await 화면.칩들.count(), 49, { blocker: true });
  });
  await test.step('50번째 후보 선택', async () => {
    await 화면.안고른후보누르기(params.검색어들.split(','));
    await 화면.칩들.nth(49).waitFor({ timeout: 10_000 }).then(() => undefined, () => undefined);
    const 토스트 = await verify('토스트가 노출되지 않는다', await 화면.알림.모두.first().isVisible(), false);
    const 칩 = await verify('칩이 50개 표시된다', await 화면.칩들.count(), 50);
    await verify('토스트 없이 칩이 50개 표시된다', 토스트 && 칩, true);
  });
});
