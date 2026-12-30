import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 유행중화면 } from './pages/explore.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-TAG-005',
  name: '유행 소식 링크 화면 진입 시 그 링크를 공유한 글이 표시된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 유행중화면(page);

  await test.step('일반 회원 로그인 후 [유행 중] [소식] 탭 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 화면.비어도열기();
    await 화면.탭선택('소식', '/explore/links');
    const 있음 = await 화면.소식공유수들.first().waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('유행 소식이 노출된다', 있음, true, { blocker: true });
  });

  await test.step('유행 소식 링크 화면 진입', async () => {
    await 화면.첫소식열기();
    const 보임 = await 화면.링크글들.모두.first().waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('그 링크를 공유한 글이 표시된다', 보임, true);
  });
});
