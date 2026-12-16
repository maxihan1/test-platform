import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 웹로그인, 주소경로, 탭제목, 화면받기 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-WEB-017',
  name: '비밀번호 바꾸기 화면 GET /Account/ChangePassword 호출 시 탭 제목이 "Change Password - Account Manager" 로 반환된다',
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

  await test.step('비밀번호 바꾸기 화면 GET /Account/ChangePassword 호출', async () => {
    const 결과 = await 화면받기(request, '/Account/ChangePassword');
    await verify('탭 제목이 "Change Password - Account Manager" 로 반환된다', 탭제목(결과.html), 'Change Password - Account Manager');
  });
});
