import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 웹로그인, 주소경로, 화면받기 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-WEB-004',
  name: 'GET /Account/Logout 호출 시 홈으로 302 이동한다',
  apiDoc: 2,
  precondition: ['일반 회원 웹 로그인 상태'],
  params: z.object({
    playerId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    playerPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ request, params }) => {
  await test.step('일반 회원 웹 로그인', async () => {
    const 로그인 = await 웹로그인(request, params.playerId ?? '', params.playerPassword ?? '');
    await verify('웹 로그인 뒤 이동 주소가 /Account/Dashboard 로 반환된다', 주소경로(로그인.위치), '/Account/Dashboard', { blocker: true });
  });

  await test.step('GET /Account/Logout 호출', async () => {
    const 결과 = await 화면받기(request, '/Account/Logout');
    const 코드 = await verify('로그아웃 응답 코드가 302 로 반환된다', 결과.상태, 302);
    const 이동 = await verify('로그아웃 뒤 이동 주소가 홈(/ 또는 /Home)으로 반환된다', ['/', '/home'].includes(주소경로(결과.위치).toLowerCase()), true);
    await verify('홈으로 302 이동한다', 코드 && 이동, true);
  });

  await test.step('로그아웃 후 GET /Account/Dashboard 호출', async () => {
    const 결과 = await 화면받기(request, '/Account/Dashboard');
    await verify('로그아웃 뒤 대시보드 이동 주소가 /Home?ReturnUrl= 로 시작한다', 주소경로(결과.위치).toLowerCase().startsWith('/home?returnurl='), true);
  });
});
