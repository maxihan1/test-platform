import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 점검끄기 } from './helpers/ops-api.helper.js';
import { 점검화면 } from './pages/maintenance.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-MAINT-002',
  name: '점검 화면 시작 · 끝 비우고 점검 켜기 저장 시 현재 상태 칩이 붉은 바탕 "점검 중"으로 표시된다',
  platforms: ['desktop'],
  precondition: ['점검 꺼짐 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 점검화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.cleanup('점검 끄기', async () => {
    await 점검끄기(page);
  });
  await test.step('점검 화면 진입', async () => {
    await 화면.열기();
    await verify('저장 전 현재 상태 칩이 "운영 중"으로 표시된다', await 화면.상태칩글(), '운영 중', { blocker: true });
  });
  await test.step('시작 · 끝 비우고 점검 켜기 저장', async () => {
    await 화면.안내입력('[QA] BRO-FN-MAINT-002 점검 중');
    await 화면.기간입력('', '');
    await 화면.켜기체크후저장();
    await 화면.켜기확정();
    await 화면.저장될때까지();
    const [빨강 = 0, 초록 = 0, 파랑 = 0] = ((await 화면.상태칩바탕()).match(/\d+/g) ?? []).map(Number);
    const 글 = await verify('현재 상태 칩이 "점검 중"으로 표시된다', await 화면.상태칩글(), '점검 중');
    const 바탕 = await verify('현재 상태 칩 바탕이 붉은색으로 표시된다', 빨강 > 초록 && 빨강 > 파랑, true);
    await verify('현재 상태 칩이 붉은 바탕 "점검 중"으로 표시된다', 글 && 바탕, true);
  });
});
