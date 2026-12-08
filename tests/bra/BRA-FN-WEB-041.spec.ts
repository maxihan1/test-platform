import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 버튼글들, 웹로그인, 주소경로, 태그글들, 화면글, 화면받기 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-WEB-041',
  name: 'GET /Account/Dashboard 호출 시 "Account Dashboard" 큰 제목 · "Account Settings" 상자 · [Edit Details] · [Change Password] 버튼 · "Your Characters" · [Logout] 버튼이 반환된다',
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

  await test.step('GET /Account/Dashboard 호출', async () => {
    const 결과 = await 화면받기(request, '/Account/Dashboard');
    const 버튼 = 버튼글들(결과.html);
    const 제목 = await verify('대시보드 큰 제목이 "Account Dashboard" 로 반환된다', 태그글들(결과.html, 'h1').join(', '), 'Account Dashboard');
    const 상자 = await verify('대시보드에 "Account Settings" 상자가 반환된다', 화면글(결과.html).includes('Account Settings'), true);
    const 수정 = await verify('대시보드에 [Edit Details] 버튼이 반환된다', 버튼.includes('Edit Details'), true);
    const 비밀번호 = await verify('대시보드에 [Change Password] 버튼이 반환된다', 버튼.includes('Change Password'), true);
    const 캐릭터 = await verify('대시보드에 "Your Characters" 소제목이 반환된다', 태그글들(결과.html, 'h3').includes('Your Characters'), true);
    const 로그아웃 = await verify('대시보드에 [Logout] 버튼이 반환된다', 버튼.includes('Logout'), true);
    await verify('"Account Dashboard" 큰 제목 · "Account Settings" 상자 · [Edit Details] · [Change Password] 버튼 · "Your Characters" · [Logout] 버튼이 반환된다', 제목 && 상자 && 수정 && 비밀번호 && 캐릭터 && 로그아웃, true);
  });
});
