import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';
import { 환경설정화면 } from './pages/preferences.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PREF-010',
  name: '환경설정 [알림] 화면 진입 시 "누군가 나를 팔로우 했을 때"가 켜짐, "누군가 내 게시물을 부스트 했을 때"가 꺼짐으로 표시된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 웹 = new 계정확인웹화면(page);
  const 설정 = new 환경설정화면(page);

  await test.step('신규 가입 계정으로 로그인', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await verify('신규 가입 계정으로 로그인된다', 웹.경로().startsWith('/auth/'), false, { blocker: true });
  });

  await test.step('환경설정 [알림] 화면 진입', async () => {
    await 설정.열기('이메일 알림');
    const 팔로우 = await verify('"누군가 나를 팔로우 했을 때"가 켜짐으로 표시된다', await 설정.켜짐(설정.확인칸('누군가 나를 팔로우 했을 때')), true);
    const 부스트 = await verify('"누군가 내 게시물을 부스트 했을 때"가 꺼짐으로 표시된다', await 설정.켜짐(설정.확인칸('누군가 내 게시물을 부스트 했을 때')), false);
    await verify('"누군가 나를 팔로우 했을 때"가 켜짐, "누군가 내 게시물을 부스트 했을 때"가 꺼짐으로 표시된다', 팔로우 && 부스트, true);
  });
});
