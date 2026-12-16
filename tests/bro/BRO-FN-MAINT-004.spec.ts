import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 날짜칸값 } from './helpers/data.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 점검끄기 } from './helpers/ops-api.helper.js';
import { 점검화면 } from './pages/maintenance.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-MAINT-004',
  name: '점검 화면 시작 그저께 · 끝 어제로 점검 켜기 저장 시 현재 상태 칩이 "점검 예약"으로 표시된다',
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
  await test.step('시작 그저께 · 끝 어제로 점검 켜기 저장', async () => {
    await 화면.안내입력('[QA] BRO-FN-MAINT-004 지난 기간');
    await 화면.기간입력(날짜칸값(-2, 10), 날짜칸값(-1, 10));
    await 화면.켜기체크후저장();
    await 화면.켜기확정();
    await 화면.저장될때까지();
    await verify('현재 상태 칩이 "점검 예약"으로 표시된다', await 화면.상태칩글(), '점검 예약');
  });
});
