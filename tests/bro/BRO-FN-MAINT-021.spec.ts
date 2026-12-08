import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 점검끄기 } from './helpers/ops-api.helper.js';
import { 점검화면 } from './pages/maintenance.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-MAINT-021',
  name: '점검 화면 아무것도 바꾸지 않고 [저장] 두 번 선택 시 두 번 모두 "점검 설정을 저장했습니다" 문구가 토스트로 노출된다',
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
  await test.step('아무것도 바꾸지 않고 [저장] 두 번 선택', async () => {
    await 화면.저장누르기();
    const 첫번 = await verify('첫 번째 [저장] 선택 뒤 "점검 설정을 저장했습니다" 문구가 토스트로 노출된다', await 화면.토스트뜨나('점검 설정을 저장했습니다'), true);
    await 화면.토스트사라질때까지('점검 설정을 저장했습니다');
    await 화면.저장누르기();
    const 두번 = await verify('두 번째 [저장] 선택 뒤 "점검 설정을 저장했습니다" 문구가 토스트로 노출된다', await 화면.토스트뜨나('점검 설정을 저장했습니다'), true);
    await verify('두 번 모두 "점검 설정을 저장했습니다" 문구가 토스트로 노출된다', 첫번 && 두번, true);
  });
});
