import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { type 일회용계정, 비밀번호바꾸기제출, 웹로그인, 일회용계정만들기, 주소경로, 화면글 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-WEB-056',
  name: 'POST /Account/ChangePassword 를 서로 다른 새 비밀번호 · 확인으로 호출 시 "The new password and confirmation password do not match." 문구가 반환된다',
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

  await test.step('POST /Account/ChangePassword 를 서로 다른 새 비밀번호 · 확인으로 호출', async () => {
    const 결과 = await 비밀번호바꾸기제출(request, { OldPassword: 계정.비밀번호, NewPassword: 'abcdef', ConfirmPassword: 'abcdeg' });
    await verify('"The new password and confirmation password do not match." 문구가 반환된다', 화면글(결과.html).includes('The new password and confirmation password do not match.'), true);
  });
});
