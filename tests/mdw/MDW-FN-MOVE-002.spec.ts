import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 별칭화면 } from './pages/aliases.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-MOVE-002',
  name: '/settings/aliases 진입 시 별칭 목록에 일회용 · 계정 이동 계정과 [별칭 연결 끊기]가 노출된다',
  precondition: ['일회용 · 계정 이동 대상 계정 로그인 상태'],
  params: z.object({
    targetId: z.string().describe('일회용 · 계정 이동 대상 아이디').optional().meta({ secret: true, account: '일회용 · 계정 이동 대상' }),
    targetPassword: z.string().describe('일회용 · 계정 이동 대상 비밀번호').optional().meta({ secret: true, account: '일회용 · 계정 이동 대상' }),
    moveId: z.string().describe('일회용 · 계정 이동 아이디').optional().meta({ secret: true, account: '일회용 · 계정 이동' }),
    movePassword: z.string().describe('일회용 · 계정 이동 비밀번호').optional().meta({ secret: true, account: '일회용 · 계정 이동' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 별칭화면(page);
  const 이동계정 = (params.moveId ?? '').split('@')[0] ?? '';

  await test.step('일회용 · 계정 이동 대상 계정 로그인', async () => {
    await 로그인하기(page, params.targetId, params.targetPassword);
  });

  await test.step('/settings/aliases 진입', async () => {
    await 화면.열기();
    const 계정 = await verify('별칭 목록에 일회용 · 계정 이동 계정이 노출된다', await 화면.줄(이동계정).first().isVisible(), true);
    const 끊기 = await verify('[별칭 연결 끊기]가 노출된다', await 화면.연결끊기들.first().isVisible(), true);
    await verify('별칭 목록에 일회용 · 계정 이동 계정과 [별칭 연결 끊기]가 노출된다', 계정 && 끊기, true);
  });
});
