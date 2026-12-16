import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { type 일회용계정, 비밀번호바꾸기제출, 웹로그인, 일회용계정만들기, 주소경로, 탭제목 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-WEB-050',
  name: 'POST /Account/ChangePassword 를 현재 비밀번호 없이 호출 시 비밀번호 바꾸기 화면이 200 으로 다시 반환된다',
  apiDoc: 2,
  precondition: ['일회용 계정 웹 로그인 상태'],
  techniques: ['동등 분할'],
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

  await test.step('POST /Account/ChangePassword 를 현재 비밀번호 없이 호출', async () => {
    const 결과 = await 비밀번호바꾸기제출(request, { NewPassword: 'abcdef', ConfirmPassword: 'abcdef' });
    const 코드 = await verify('비밀번호 바꾸기 응답 코드가 200 으로 반환된다', 결과.상태, 200);
    const 화면 = await verify('비밀번호 바꾸기 탭 제목이 "Change Password - Account Manager" 로 반환된다', 탭제목(결과.html), 'Change Password - Account Manager');
    await verify('비밀번호 바꾸기 화면이 200 으로 다시 반환된다', 코드 && 화면, true);
  });
});
