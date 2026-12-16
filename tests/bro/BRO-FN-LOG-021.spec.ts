import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 계정번호, 제재모두풀기 } from './helpers/ops-api.helper.js';
import { 기록화면 } from './pages/logs.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-LOG-021',
  name: '기록 화면 qa_player2 사유를 비운 정지 등록 시도 후 진입 시 맨 위 줄 작업이 시도 전과 같게 표시된다',
  platforms: ['desktop'],
  precondition: ['qa_player2 정지 없음'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

test(spec, async ({ page, params }) => {
  const 화면 = new 기록화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.cleanup('qa_player2 제재 해제', async () => {
    await 제재모두풀기(page, await 계정번호(page, 'qa_player2'));
  });
  let 전 = '';
  await test.step('기록 화면 qa_player2 기록 진입', async () => {
    await 화면.조건열기({ q: 'qa_player2' });
    전 = JSON.stringify(await 화면.맨위줄());
    await verify('맨 위 줄 작업이 표시된다', ((await 화면.맨위줄())['작업'] ?? '') !== '', true, { blocker: true });
  });
  await test.step('사유를 비운 정지 등록 시도 후 기록 화면 진입', async () => {
    const 응답 = await page.request.post(`/api/ops/users/${String(await 계정번호(page, 'qa_player2'))}/sanctions`, { data: { type: 'SUSPEND', reason: '', endsAt: null } });
    await verify('정지 등록 요청이 거절된다', 응답.ok(), false, { blocker: true });
    await 화면.조건열기({ q: 'qa_player2' });
    await verify('맨 위 줄 작업이 시도 전과 같게 표시된다', JSON.stringify(await 화면.맨위줄()), 전);
  });
});
