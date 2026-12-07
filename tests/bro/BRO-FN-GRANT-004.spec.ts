import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 지급화면 } from './pages/grants.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-GRANT-004',
  name: '지급 · 회수 화면 받는 캐릭터 칸에 "qa" 입력 시 후보가 이름 가나다순으로 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
    검색어: z.string().describe('받는 캐릭터 검색어 — 캐릭터가 2명 이상 걸리는 글').default('qa'),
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
    const 이름들 = (await 화면.후보글들()).map((글) => 글.split(' #')[0] ?? '');
    const 가나다 = [...이름들].sort((가, 나) => 가.localeCompare(나, 'ko'));
    await verify('후보가 2명 이상 노출된다', 이름들.length >= 2, true);
    await verify('후보가 이름 가나다순으로 노출된다', 이름들.join(', '), 가나다.join(', '));
  });
});
