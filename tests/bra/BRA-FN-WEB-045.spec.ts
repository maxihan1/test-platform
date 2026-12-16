import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 링크들, 버튼글들, 웹로그인, 입력칸들, 주소경로, 태그글들, 화면글, 화면받기 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-WEB-045',
  name: 'GET /Account/Edit 호출 시 "Edit Account Details" 큰 제목 · 읽기 전용 UserName · "Username cannot be changed." · Email 입력 · [Save Changes] · [Cancel] 버튼 · [Logout] 링크가 반환된다',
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

  await test.step('GET /Account/Edit 호출', async () => {
    const 결과 = await 화면받기(request, '/Account/Edit');
    const 칸들 = 입력칸들(결과.html);
    const 버튼 = 버튼글들(결과.html);
    const 제목 = await verify('정보 수정 큰 제목이 "Edit Account Details" 로 반환된다', 태그글들(결과.html, 'h1').join(', '), 'Edit Account Details');
    const 아이디 = await verify('UserName 입력칸이 읽기 전용으로 반환된다', 칸들.find((칸) => 칸.이름 === 'UserName')?.읽기전용, true);
    const 안내 = await verify('"Username cannot be changed." 안내가 반환된다', 화면글(결과.html).includes('Username cannot be changed.'), true);
    const 이메일 = await verify('Email 입력칸이 반환된다', 칸들.some((칸) => 칸.이름 === 'Email' && !칸.읽기전용), true);
    const 저장 = await verify('정보 수정 화면에 [Save Changes] 버튼이 반환된다', 버튼.includes('Save Changes'), true);
    const 취소 = await verify('정보 수정 화면에 [Cancel] 버튼이 반환된다', 버튼.includes('Cancel'), true);
    const 로그아웃 = await verify('정보 수정 화면에 [Logout] 링크가 반환된다', 링크들(결과.html).some((줄) => 줄.글 === 'Logout'), true);
    await verify('"Edit Account Details" 큰 제목 · 읽기 전용 UserName · "Username cannot be changed." · Email 입력 · [Save Changes] · [Cancel] 버튼 · [Logout] 링크가 반환된다', 제목 && 아이디 && 안내 && 이메일 && 저장 && 취소 && 로그아웃, true);
  });
});
