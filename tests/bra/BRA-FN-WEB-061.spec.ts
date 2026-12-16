import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { type 일회용계정, 비밀번호바꾸기제출, 웹로그인, 일회용계정만들기, 주소경로, 탭제목, 화면받기 } from './helpers/web.helper.js';
import { 꼬리표 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-WEB-061',
  name: '바꾸기 전 쿠키로 GET /Account/Dashboard 호출 시 대시보드가 200 으로 반환된다',
  apiDoc: 2,
  precondition: ['일회용 계정 웹 로그인 상태', '비밀번호를 바꾼 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ request, admin }) => {
  let 계정: 일회용계정 = { 가입상태: 0, 아이디: '', 비밀번호: '', 이메일: '', 계정번호: -1 };

  await test.step('일회용 계정 가입 후 웹 로그인', async () => {
    계정 = await 일회용계정만들기(request, admin);
    const 로그인 = await 웹로그인(request, 계정.아이디, 계정.비밀번호);
    await verify('일회용 계정 웹 로그인 뒤 이동 주소가 /Account/Dashboard 로 반환된다', 주소경로(로그인.위치), '/Account/Dashboard', { blocker: true });
  });

  await test.step('비밀번호를 새 값으로 바꾸기', async () => {
    const 새비밀번호 = `Np-${꼬리표()}`;
    const 결과 = await 비밀번호바꾸기제출(request, { OldPassword: 계정.비밀번호, NewPassword: 새비밀번호, ConfirmPassword: 새비밀번호 });
    await verify('비밀번호 바꾸기 뒤 이동 주소가 /Account/Dashboard 로 반환된다', 주소경로(결과.위치), '/Account/Dashboard', { blocker: true });
  });

  await test.step('바꾸기 전 쿠키로 GET /Account/Dashboard 호출', async () => {
    const 결과 = await 화면받기(request, '/Account/Dashboard');
    const 코드 = await verify('대시보드 응답 코드가 200 으로 반환된다', 결과.상태, 200);
    const 화면 = await verify('대시보드 탭 제목이 "Dashboard - Account Manager" 로 반환된다', 탭제목(결과.html), 'Dashboard - Account Manager');
    await verify('대시보드가 200 으로 반환된다', 코드 && 화면, true);
  });
});
