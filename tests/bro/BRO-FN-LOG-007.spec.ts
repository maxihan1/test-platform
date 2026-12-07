import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자기록 } from './helpers/ops-api.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 기록화면 } from './pages/logs.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-LOG-007',
  name: '기록 화면 운영자 작업 검색 칸에 "qa_player2" 입력 시 표 줄마다 운영자 · 대상 · 내용 가운데 "qa_player2"가 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['대상이 "qa_player2"인 제재 기록 있음'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
    검색어: z.string().describe('검색어 — 기록이 있는 대상 아이디').default('qa_player2'),
  }),
  expected: null,
});

test(spec, async ({ page, params }) => {
  const 화면 = new 기록화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.step('기록 화면 진입', async () => {
    await 화면.열기();
    await verify('대상이 "qa_player2"인 제재 기록이 1건 이상 표시된다', (await 운영자기록(page, { area: 'SANCTION', q: params.검색어 })).total > 0, true, { blocker: true });
  });
  await test.step('운영자 작업 검색 칸에 "qa_player2" 입력', async () => {
    await 화면.검색(params.검색어);
    await verify('검색 결과 줄이 1건 이상 표시된다', (await 화면.표읽기()).length > 0, true);
    await verify('표 줄마다 운영자 · 대상 · 내용 가운데 "qa_player2"가 표시된다', (await 화면.표읽기()).filter((r) => ![r['운영자'], r['대상'], r['내용']].some((t) => (t ?? '').includes(params.검색어))).length, 0);
  });
});
