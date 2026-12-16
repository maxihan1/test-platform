import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 제재없는계정 } from './helpers/ops-query.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 유저화면 } from './pages/users.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-USER-026',
  name: '유저 · 제재 화면 그 계정 상세 패널 진입 시 "제재 이력이 없습니다" 문구가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['제재 이력 없는 계정 있음'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 유저화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.step('그 계정 상세 패널 진입', async () => {
    const 대상 = await 제재없는계정(page);
    await 화면.열기({ id: 대상.id });
    await verify('그 계정 상세 패널이 표시된다', await 화면.상세아이디(), 대상.userName, { blocker: true });
    await verify('"제재 이력이 없습니다" 문구가 노출된다', await 화면.제재없음.isVisible(), true);
  });
});
