import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 버튼글들, 웹로그인, 입력칸들, 주소경로, 태그글들, 화면받기 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-WEB-049',
  name: 'GET /Account/ChangePassword 호출 시 "Security Settings" 큰 제목 · "Update Password" 카드 · Current Password · New Password · Confirm New Password 입력 · [Update Password] · [Cancel] 버튼이 반환된다',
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

  await test.step('GET /Account/ChangePassword 호출', async () => {
    const 결과 = await 화면받기(request, '/Account/ChangePassword');
    const 버튼 = 버튼글들(결과.html);
    const 제목 = await verify('비밀번호 바꾸기 큰 제목이 "Security Settings" 로 반환된다', 태그글들(결과.html, 'h1').join(', '), 'Security Settings');
    const 카드 = await verify('카드 제목이 "Update Password" 로 반환된다', 태그글들(결과.html, 'h5').join(', '), 'Update Password');
    const 라벨 = await verify('입력칸 라벨이 Current Password · New Password · Confirm New Password 로 반환된다', 태그글들(결과.html, 'label').join(', '), 'Current Password, New Password, Confirm New Password');
    const 입력 = await verify('입력칸이 OldPassword · NewPassword · ConfirmPassword 로 반환된다', 입력칸들(결과.html).map((칸) => 칸.이름).join(', '), 'OldPassword, NewPassword, ConfirmPassword');
    const 바꾸기 = await verify('비밀번호 바꾸기 화면에 [Update Password] 버튼이 반환된다', 버튼.includes('Update Password'), true);
    const 취소 = await verify('비밀번호 바꾸기 화면에 [Cancel] 버튼이 반환된다', 버튼.includes('Cancel'), true);
    await verify('"Security Settings" 큰 제목 · "Update Password" 카드 · Current Password · New Password · Confirm New Password 입력 · [Update Password] · [Cancel] 버튼이 반환된다', 제목 && 카드 && 라벨 && 입력 && 바꾸기 && 취소, true);
  });
});
