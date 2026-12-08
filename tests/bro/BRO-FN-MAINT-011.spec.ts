import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유표시 } from './helpers/data.helper.js';
import { 점검기록건수 } from './helpers/ops-query.helper.js';
import { 대시보드화면 } from './pages/dashboard.page.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 점검끄기 } from './helpers/ops-api.helper.js';
import { 점검화면 } from './pages/maintenance.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-MAINT-011',
  name: '점검 화면 안내 문구 변경 후 저장하고 뒤로 가기 시 운영자 작업 기록에 그 안내 문구 점검 줄이 1건 표시된다',
  platforms: ['desktop'],
  precondition: ['점검 꺼짐 상태'],
  techniques: ['오류 추정'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({
    기록건수: z.number().describe('그 안내 문구 점검 기록 줄 수').default(1),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 점검화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.cleanup('점검 끄기', async () => {
    await 점검끄기(page);
  });
  await test.step('점검 화면 진입', async () => {
    await new 대시보드화면(page).열기();
    await 화면.열기();
    await verify('저장 전 현재 상태 칩이 "운영 중"으로 표시된다', await 화면.상태칩글(), '운영 중', { blocker: true });
  });
  await test.step('안내 문구 변경 후 저장하고 뒤로 가기', async () => {
    const 표시 = 고유표시();
    await 화면.안내입력(`[QA] BRO-FN-MAINT-011 ${표시}`);
    await 화면.저장하고뒤로가기();
    await verify('운영자 작업 기록에 그 안내 문구 점검 줄이 1건 표시된다', await 점검기록건수(page, 표시), expected.기록건수);
  });
});
