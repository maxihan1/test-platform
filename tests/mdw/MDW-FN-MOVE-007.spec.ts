import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정삭제화면 } from './pages/delete.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-MOVE-007',
  name: '계정 삭제 화면 틀린 암호로 [계정 삭제] 선택 시 "입력한 정보가 올바르지 않습니다" 문구가 노출된다',
  precondition: ['일회용 · 계정 삭제 계정 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    delId: z.string().describe('일회용 · 계정 삭제 아이디').optional().meta({ secret: true, account: '일회용 · 계정 삭제' }),
    delPassword: z.string().describe('일회용 · 계정 삭제 비밀번호').optional().meta({ secret: true, account: '일회용 · 계정 삭제' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 계정삭제화면(page);
  const 사용자명 = (params.delId ?? '').split('@')[0] ?? '';

  await test.step('일회용 · 계정 삭제 계정 로그인', async () => {
    await 로그인하기(page, params.delId, params.delPassword);
    await 화면.열기();
    await verify('[계정 삭제] 화면이 노출된다', await 화면.삭제.isVisible(), true, { blocker: true });
  });

  await test.step('틀린 암호로 [계정 삭제] 선택', async () => {
    await 화면.틀린암호로삭제(사용자명, `${params.delPassword ?? ''}-wrong`);
    await verify('"입력한 정보가 올바르지 않습니다" 문구가 노출된다', await 화면.알림('입력한 정보가 올바르지 않습니다').isVisible(), true);
  });
});
