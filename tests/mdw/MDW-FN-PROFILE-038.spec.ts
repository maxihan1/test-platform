import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { API } from './helpers/api.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PROFILE-038',
  name: 'hana_photo 프로필 진입 후 새로고침 시 팔로워 수 · 게시물 수가 API 응답 값과 같게 표시된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 프로필동작화면(page);

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 화면.열기('hana_photo');
    await verify('hana_photo 프로필 화면이 노출된다', await 화면.이름.isVisible(), true, { blocker: true });
  });

  await test.step('hana_photo 프로필 진입 후 새로고침', async () => {
    await 화면.새로고침();
    const 계정 = (await API(page, 'GET', '/api/v1/accounts/lookup?acct=hana_photo')) as { followers_count: number; statuses_count: number; created_at: string };
    const 만든날 = new Date(계정.created_at);
    await verify('가입일이 API 응답 값과 같게 표시된다', await 화면.가입일(), `${만든날.getUTCFullYear()}-${만든날.getUTCMonth() + 1}-${만든날.getUTCDate()}`);
    const 팔로워 = await verify('팔로워 수가 API 응답 값과 같게 표시된다', await 화면.숫자값('팔로워'), 계정.followers_count);
    const 게시물 = await verify('게시물 수가 API 응답 값과 같게 표시된다', await 화면.숫자값('게시물'), 계정.statuses_count);
    await verify('팔로워 수 · 게시물 수가 API 응답 값과 같게 표시된다', 팔로워 && 게시물, true);
  });
});
