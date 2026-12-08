import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { type 일회용계정, 비밀번호바꾸기제출, 웹로그인, 일회용계정만들기, 주소경로, 화면글, 화면받기 } from './helpers/web.helper.js';
import { 꼬리표 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-WEB-060',
  name: '일회용 계정 POST /Account/ChangePassword 로 새 비밀번호 저장 시 "Password changed successfully!" 알림의 대시보드로 이동한다',
  apiDoc: 2,
  precondition: ['일회용 계정 웹 로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ request, admin }) => {
  let 계정: 일회용계정 = { 가입상태: 0, 아이디: '', 비밀번호: '', 이메일: '', 계정번호: -1 };

  const 새비밀번호 = `Np-${꼬리표()}`;

  await test.step('일회용 계정 가입 후 웹 로그인', async () => {
    계정 = await 일회용계정만들기(request, admin);
    const 로그인 = await 웹로그인(request, 계정.아이디, 계정.비밀번호);
    await verify('일회용 계정 웹 로그인 뒤 이동 주소가 /Account/Dashboard 로 반환된다', 주소경로(로그인.위치), '/Account/Dashboard', { blocker: true });
  });

  await test.step('POST /Account/ChangePassword 로 새 비밀번호 저장', async () => {
    const 결과 = await 비밀번호바꾸기제출(request, { OldPassword: 계정.비밀번호, NewPassword: 새비밀번호, ConfirmPassword: 새비밀번호 });
    const 코드 = await verify('비밀번호 바꾸기 응답 코드가 302 로 반환된다', 결과.상태, 302);
    const 이동 = await verify('비밀번호 바꾸기 뒤 이동 주소가 /Account/Dashboard 로 반환된다', 주소경로(결과.위치), '/Account/Dashboard');
    const 대시보드 = await 화면받기(request, '/Account/Dashboard');
    const 알림 = await verify('대시보드에 "Password changed successfully!" 알림이 반환된다', 화면글(대시보드.html).includes('Password changed successfully!'), true);
    await verify('"Password changed successfully!" 알림의 대시보드로 이동한다', 코드 && 이동 && 알림, true);
  });

  await test.step('로그아웃 후 새 비밀번호로 웹 로그인', async () => {
    await 화면받기(request, '/Account/Logout');
    const 로그인 = await 웹로그인(request, 계정.아이디, 새비밀번호);
    await verify('새 비밀번호 웹 로그인 뒤 이동 주소가 /Account/Dashboard 로 반환된다', 주소경로(로그인.위치), '/Account/Dashboard');
  });
});
