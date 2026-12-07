import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정삭제화면 } from './pages/delete.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-MOVE-003',
  name: '사용자명 확인 라벨이 노출된다',
  precondition: ['일회용 · 계정 삭제 계정 로그인 상태'],
  params: z.object({
    delId: z.string().describe('일회용 · 계정 삭제 아이디').optional().meta({ secret: true, account: '일회용 · 계정 삭제' }),
    delPassword: z.string().describe('일회용 · 계정 삭제 비밀번호').optional().meta({ secret: true, account: '일회용 · 계정 삭제' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 계정삭제화면(page);

  await test.step('일회용 · 계정 삭제 계정 로그인', async () => {
    await 로그인하기(page, params.delId, params.delPassword);
  });

  await test.step('/settings/delete 진입', async () => {
    await 화면.열기();
    await verify('사용자명 확인 라벨이 노출된다', (await 화면.사용자명확인라벨()).length > 0, true);
  });
});
