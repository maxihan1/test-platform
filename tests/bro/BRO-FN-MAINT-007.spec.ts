import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유표시 } from './helpers/data.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 점검끄기 } from './helpers/ops-api.helper.js';
import { 점검화면 } from './pages/maintenance.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-MAINT-007',
  name: '점검 화면 스위치는 그대로 두고 안내 문구만 변경 후 [저장] 선택 시 확인 창 없이 "점검 설정을 저장했습니다" 문구가 토스트로 노출된다',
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
  await test.step('스위치는 그대로 두고 안내 문구만 변경 후 [저장] 선택', async () => {
    await 화면.안내입력(`[QA] BRO-FN-MAINT-007 ${고유표시()}`);
    await 화면.저장누르기();
    const 토스트 = await verify('저장 뒤 "점검 설정을 저장했습니다" 문구가 토스트로 노출된다', await 화면.토스트뜨나('점검 설정을 저장했습니다'), true);
    const 창없음 = await verify('확인 창이 노출되지 않는다', await 화면.창이떠있나(), false);
    await verify('확인 창 없이 "점검 설정을 저장했습니다" 문구가 토스트로 노출된다', 토스트 && 창없음, true);
  });
});
