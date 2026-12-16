import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 유저화면 } from './pages/users.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-USER-036',
  name: '유저 · 제재 화면 /users?id=99999999 주소 진입 시 본문이 "유저를 찾을 수 없습니다" 한 줄로 표시되고 같은 문구가 토스트로 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 유저화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.step('/users?id=99999999 주소 진입', async () => {
    await 화면.열기({ id: 99999999 });
    const 토스트 = await verify('같은 문구가 토스트로 노출된다', await 화면.보일때까지(화면.알림.글('유저를 찾을 수 없습니다')), true);
    const 본문 = await verify('본문이 "유저를 찾을 수 없습니다" 한 줄로 표시된다', await 화면.본문글(), '유저를 찾을 수 없습니다');
    await verify('본문이 "유저를 찾을 수 없습니다" 한 줄로 표시되고 같은 문구가 토스트로 노출된다', 본문 && 토스트, true);
  });
});
