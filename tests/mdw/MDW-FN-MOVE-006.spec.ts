import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정설정화면 } from './pages/account-edit.page.js';
import { 계정이동화면 } from './pages/migration.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-MOVE-006',
  name: '[리디렉트 취소하기] 선택 시 "리다이렉트 중이기 때문에 비활성 상태입니다." 문구가 노출되지 않는다',
  precondition: ['리디렉션을 설정한 일회용 · 계정 이동 계정 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    moveId: z.string().describe('일회용 · 계정 이동 아이디').optional().meta({ secret: true, account: '일회용 · 계정 이동' }),
    movePassword: z.string().describe('일회용 · 계정 이동 비밀번호').optional().meta({ secret: true, account: '일회용 · 계정 이동' }),
    targetId: z.string().describe('일회용 · 계정 이동 대상 아이디').optional().meta({ secret: true, account: '일회용 · 계정 이동 대상' }),
    targetPassword: z.string().describe('일회용 · 계정 이동 대상 비밀번호').optional().meta({ secret: true, account: '일회용 · 계정 이동 대상' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 이동 = new 계정이동화면(page);
  const 계정 = new 계정설정화면(page);
  const 대상 = (params.targetId ?? '').split('@')[0] ?? '';
  let 설정함 = false;

  try {
    await test.step('일회용 · 계정 이동 계정 로그인', async () => {
      await 로그인하기(page, params.moveId, params.movePassword);
      await 이동.리디렉션열기();
      await verify('[리디렉션 설정] 화면이 노출된다', await 이동.리디렉션설정.isVisible(), true, { blocker: true });
    });

    await test.step('리디렉션 설정', async () => {
      await 이동.리디렉션저장(대상, params.movePassword ?? '');
      설정함 = true;
      await 계정.열기();
      await verify('[리디렉트 취소하기]가 노출된다', await 계정.리디렉트취소.isVisible(), true, { blocker: true });
    });

    await test.step('[리디렉트 취소하기] 선택', async () => {
      await 계정.리디렉트취소누르기();
      await 이동.리디렉트취소확정();
      await 계정.열기();
      await verify('"리다이렉트 중이기 때문에 비활성 상태입니다." 문구가 노출되지 않는다', await 계정.문구('리다이렉트 중이기 때문에 비활성 상태입니다.').isVisible(), false);
    });
  } finally {
    if (설정함) await 이동.리디렉트취소확정();
  }
});
