import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 지급화면 } from './pages/grants.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-GRANT-001',
  name: '지급 · 회수 화면 받는 캐릭터 칸에 "qa" 입력 시 후보 버튼이 "<이름> #<캐릭터 번호> · 계정 <계정 번호> · Lv <레벨>" 형식으로 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
    검색어: z.string().describe('받는 캐릭터 검색어 — 캐릭터가 1명 이상 걸리는 글').default('qa'),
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
  await test.step('받는 캐릭터 칸에 "qa" 입력', async () => {
    await 화면.캐릭터검색(params.검색어);
    const 글들 = await 화면.후보글들();
    await verify('후보 버튼이 1개 이상 노출된다', 글들.length > 0, true);
    await verify('후보 버튼이 "<이름> #<캐릭터 번호> · 계정 <계정 번호> · Lv <레벨>" 형식으로 노출된다', 글들.filter((글) => !/^\S+ #\d+ · 계정 \d+ · Lv \d+$/.test(글)).join(', '), '');
  });
});
