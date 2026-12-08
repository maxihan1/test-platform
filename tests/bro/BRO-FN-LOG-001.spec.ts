import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 기록화면 } from './pages/logs.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-LOG-001',
  name: '기록 화면 운영자 작업 종류 [제재] 선택 상태에서 [아이템 흐름] 탭 선택 시 [종류]가 [전체]로 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 작업 종류 [제재] 선택'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({
    종류: z.string().describe('선택된 종류').default('전체'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 기록화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.step('기록 화면 운영자 작업 종류 [제재] 선택', async () => {
    await 화면.열기();
    await 화면.종류선택('제재');
    await verify('[종류]가 [제재]로 표시된다', await 화면.선택된종류(), '제재', { blocker: true });
  });
  await test.step('[아이템 흐름] 탭 선택', async () => {
    await 화면.탭선택('아이템 흐름');
    await verify('[종류]가 [전체]로 표시된다', await 화면.선택된종류(), expected.종류);
  });
});
