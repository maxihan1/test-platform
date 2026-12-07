import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정이동화면 } from './pages/migration.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-MOVE-003',
  name: '계정 이동 화면 별칭이 아닌 qa_user2 핸들로 이동 요청 시 "이 계정을 역으로 참조하지 않고 있습니다" 문구가 노출된다',
  precondition: ['일회용 · 계정 이동 계정 로그인 상태'],
  params: z.object({
    moveId: z.string().describe('일회용 · 계정 이동 아이디').optional().meta({ secret: true, account: '일회용 · 계정 이동' }),
    movePassword: z.string().describe('일회용 · 계정 이동 비밀번호').optional().meta({ secret: true, account: '일회용 · 계정 이동' }),
    이동핸들: z.string().describe('옮겨 갈 계정 핸들 — 이 계정을 별칭으로 등록하지 않은 계정').default('qa_user2'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 계정이동화면(page);

  await test.step('일회용 · 계정 이동 계정 로그인', async () => {
    await 로그인하기(page, params.moveId, params.movePassword);
    await 화면.열기();
    await verify('[계정 이동] 화면이 노출된다', await 화면.팔로워이동.isVisible(), true, { blocker: true });
  });

  await test.step('별칭이 아닌 qa_user2 핸들로 이동 요청', async () => {
    await 화면.이동요청(params.이동핸들, params.movePassword ?? '');
    await verify('"이 계정을 역으로 참조하지 않고 있습니다" 문구가 노출된다', await 화면.알림('이 계정을 역으로 참조하지 않고 있습니다').isVisible(), true);
  });
});
