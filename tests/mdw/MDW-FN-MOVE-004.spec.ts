import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 화면으로로그인 } from './helpers/login.helper.js';
import { 계정이동화면 } from './pages/migration.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-MOVE-004',
  name: '계정 이동 요청 시 "현재 계정은 사용할 수 없습니다" 문구가 노출된다',
  precondition: ['사용할 수 없는 상태의 계정'],
  held: '보류 — 이동 화면에 닿는 사용할 수 없는 계정이 없다',
  params: z.object({
    대상계정아이디: z.string().describe('사용할 수 없는 상태의 계정 아이디'),
    대상계정암호: z.string().describe('사용할 수 없는 상태의 계정 암호').meta({ secret: true }),
    이동핸들: z.string().describe('옮겨 갈 계정 핸들').default('qa_user2'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 계정이동화면(page);

  await test.step('사용할 수 없는 상태의 계정 로그인', async () => {
    await 화면으로로그인(page, params.대상계정아이디, params.대상계정암호);
    await 화면.열기();
    await verify('[계정 이동] 화면이 노출된다', await 화면.팔로워이동.isVisible(), true, { blocker: true });
  });

  await test.step('계정 이동 요청', async () => {
    await 화면.이동요청(params.이동핸들, params.대상계정암호);
    await verify('"현재 계정은 사용할 수 없습니다" 문구가 노출된다', await 화면.알림('현재 계정은 사용할 수 없습니다').isVisible(), true);
  });
});
