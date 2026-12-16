import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 기록화면 } from './pages/logs.page.js';

export const spec = defineCase({
  tcId: 'BRO-UI-LOG-004',
  name: '[종류] 선택지 [전체] · [로그인] · [제재] · [지급 · 회수] · [공지] · [점검]이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({
    선택지: z.string().describe('종류 선택지').default('전체, 로그인, 제재, 지급 · 회수, 공지, 점검'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 기록화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.step('기록 화면 진입', async () => {
    await 화면.열기();
    await verify('기록 화면 [총 N건]이 노출된다', await 화면.총건수.isVisible(), true, { blocker: true });
  });
  await test.step('기록 화면 [종류] 선택 상자 진입', async () => {
    await 화면.종류상자열기();
    await verify('[종류] 선택지 [전체] · [로그인] · [제재] · [지급 · 회수] · [공지] · [점검]이 노출된다', await 화면.선택지글(), expected.선택지);
  });
});
