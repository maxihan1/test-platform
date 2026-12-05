import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정잠그기, 내계정잠김 } from './helpers/profile-data.helper.js';
import { 신규계정로그인 } from './helpers/account.helper.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COMPOSE-007',
  name: '[공개범위와 반응] 창에서 [팔로워] 선택 후 [저장] 선택 시 "이 계정은 비공개상태가 아닙니다." 문구가 노출되지 않는다',
  precondition: ['잠긴 신규 가입 계정 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 작성화면(page);

  await test.step('잠긴 신규 가입 계정으로 로그인', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await 계정잠그기(page, true);
    await verify('신규 가입 계정이 잠긴 상태로 변경된다', await 내계정잠김(page), true, { blocker: true });
  });

  await test.step('[홈] 화면 진입', async () => {
    await 화면.열기();
    await verify('작성 상자가 노출된다', await 화면.본문입력칸.isVisible(), true, { blocker: true });
  });

  await test.step('[공개범위와 반응] 창에서 [팔로워] 선택 후 [저장] 선택', async () => {
    await 화면.공개범위바꾸기('팔로워');
    await 화면.공개범위표시기다리기('팔로워');
    await verify('"이 계정은 비공개상태가 아닙니다." 문구가 노출되지 않는다', await 화면.문구('이 계정은 비공개상태가 아닙니다.').isVisible(), false);
  });
});
