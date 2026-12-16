import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 기록화면 } from './pages/logs.page.js';
import { 유저화면 } from './pages/users.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-LOG-020',
  name: '기록 화면 유저 · 제재 화면에서 "qa_player2" 검색 후 진입 시 맨 위 줄 작업이 검색 전과 같게 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

test(spec, async ({ page, params }) => {
  const 화면 = new 기록화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  let 전 = '';
  await test.step('기록 화면 qa_player2 기록 진입', async () => {
    await 화면.조건열기({ q: 'qa_player2' });
    전 = JSON.stringify(await 화면.맨위줄());
    await verify('맨 위 줄 작업이 표시된다', ((await 화면.맨위줄())['작업'] ?? '') !== '', true, { blocker: true });
  });
  await test.step('유저 · 제재 화면에서 "qa_player2" 검색 후 기록 화면 진입', async () => {
    const 유저 = new 유저화면(page);
    await 유저.열기();
    await 유저.검색('qa_player2');
    await 화면.조건열기({ q: 'qa_player2' });
    await verify('맨 위 줄 작업이 검색 전과 같게 표시된다', JSON.stringify(await 화면.맨위줄()), 전);
  });
});
