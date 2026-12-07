import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 내사용자명 } from './helpers/profile-data.helper.js';
import { 차단목록화면 } from './pages/blocks.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-MUTE-001',
  name: '차단한 계정이 없는 상태에서 /blocks 화면 진입 시 "아직 아무도 차단하지 않았습니다." 문구가 노출된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 차단 = new 차단목록화면(page);

  await test.step('신규 가입 계정 로그인', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await verify('신규 가입 계정의 사용자명을 읽는다', (await 내사용자명(page)).length > 0, true, { blocker: true });
  });

  await test.step('/blocks 화면 진입', async () => {
    await 차단.열기();
    await verify('"아직 아무도 차단하지 않았습니다." 문구가 노출된다', await 차단.빈안내.isVisible(), true);
  });
});
