import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 점검끄기 } from './helpers/ops-api.helper.js';
import { 대시보드화면 } from './pages/dashboard.page.js';
import { 점검화면 } from './pages/maintenance.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-COMMON-001',
  name: '점검 화면에서 점검 켜기 저장 시 헤더에 [점검 중] 배지가 노출된다',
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
  await test.step('점검 화면에서 점검 켜기 저장', async () => {
    await 화면.안내입력('[QA] BRO-FN-COMMON-001 점검 배지');
    await 화면.켜기체크후저장();
    await 화면.켜기확정();
    await 화면.저장될때까지();
    const 점검화면배지 = await verify('점검 화면 헤더에 [점검 중] 배지가 노출된다', await 화면.머리배지뜨나(), true);
    const 대시보드 = new 대시보드화면(page);
    await 대시보드.열기();
    const 대시보드배지 = await verify('대시보드 화면 헤더에도 [점검 중] 배지가 노출된다', await 대시보드.머리배지뜨나(), true);
    await verify('헤더에 [점검 중] 배지가 노출된다', 점검화면배지 && 대시보드배지, true);
  });
});
