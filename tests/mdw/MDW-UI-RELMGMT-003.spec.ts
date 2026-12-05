import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 내사용자명 } from './helpers/profile-data.helper.js';
import { 단절관계화면 } from './pages/severed.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-RELMGMT-003',
  name: '"잃은 팔로워" · "잃은 팔로우" 열이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 단절 = new 단절관계화면(page);

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await verify('내 사용자명을 읽는다', (await 내사용자명(page)).length > 0, true, { blocker: true });
  });

  await test.step('계정 설정 [단절된 관계들] 진입', async () => {
    await 단절.열기();
    const 팔로워 = await verify('"잃은 팔로워" 열이 노출된다', await 단절.열이름('잃은 팔로워').isVisible(), true);
    const 팔로우 = await verify('"잃은 팔로우" 열이 노출된다', await 단절.열이름('잃은 팔로우').isVisible(), true);
    await verify('"잃은 팔로워" · "잃은 팔로우" 열이 노출된다', 팔로워 && 팔로우, true);
  });
});
