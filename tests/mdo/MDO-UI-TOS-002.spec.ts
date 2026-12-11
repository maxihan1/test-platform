import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 이용약관화면 } from './pages/terms-of-service.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-TOS-002',
  name: '"생성된 이용 약관은 자동으로 게시되지 않을 것입니다." 안내가 노출된다',
  platforms: ['desktop'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 이용약관화면(page);

  await test.step('로그인', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[이용 약관] 화면 제목이 노출된다', (await 화면.틀.제목.textContent())?.trim() ?? '', '이용 약관', { blocker: true });
  });

  await test.step('"/admin/terms_of_service/generate" 주소 진입', async () => {
    await page.goto('/admin/terms_of_service/generate');
    await verify('"생성된 이용 약관은 자동으로 게시되지 않을 것입니다." 안내가 노출된다', await 화면.자동게시안됨안내.waitFor({ timeout: 10_000 }).then(() => true, () => false), true);
  });
});
