import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내번호 } from './helpers/api.helper.js';
import { 신규계정로그인 } from './helpers/account.helper.js';
import { 개인멘션화면 } from './pages/conversations.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-DM-002',
  name: '[개인 멘션] 화면 진입 시 "개인 멘션이 없습니다." 문구가 노출된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 개인멘션화면(page);

  await test.step('신규 가입 계정으로 로그인', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await verify('신규 가입 계정 번호가 조회된다', (await 내번호(page)) !== '', true, { blocker: true });
  });

  await test.step('[개인 멘션] 화면 진입', async () => {
    await 화면.열기();
    const 보임 = await 화면.문구('개인 멘션이 없습니다. 보내거나 받으면 여기에 표시됩니다.').waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('"개인 멘션이 없습니다." 문구가 노출된다', 보임, true);
  });
});
