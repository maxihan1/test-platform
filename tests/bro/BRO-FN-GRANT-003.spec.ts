import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 지급화면 } from './pages/grants.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-GRANT-003',
  name: '지급 · 회수 화면 받는 캐릭터 칸에 "qa_player2" 입력 시 "찾는 캐릭터가 없습니다" 문구가 노출되지 않고 후보가 노출된다',
  platforms: ['desktop', 'mobile'],
  techniques: ['경계값 분석'],
  precondition: ['운영자 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
    검색어: z.string().describe('받는 캐릭터 검색어 — 캐릭터가 1명 이상 걸리는 글').default('qa_player2'),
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
  await test.step('받는 캐릭터 칸에 "qa_player2" 입력', async () => {
    await 화면.캐릭터검색(params.검색어);
    const 문구 = await verify('"찾는 캐릭터가 없습니다" 문구가 노출되지 않는다', await 화면.후보없음.isVisible(), false);
    const 후보 = await verify('후보가 노출된다', await 화면.후보들.first().isVisible(), true);
    await verify('"찾는 캐릭터가 없습니다" 문구가 노출되지 않고 후보가 노출된다', 문구 && 후보, true);
  });
});
