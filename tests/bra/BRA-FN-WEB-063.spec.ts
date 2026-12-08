import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { type 일회용계정, 웹로그인, 일회용계정만들기, 주소경로, 폼보내기 } from './helpers/web.helper.js';
import { 게임로그인 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-WEB-063',
  name: 'POST /Account/Delete 호출 시 홈으로 302 이동한다',
  apiDoc: 2,
  precondition: ['일회용 계정 웹 로그인 상태'],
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

  await test.step('POST /Account/Delete 호출', async () => {
    const 결과 = await 폼보내기(request, '/Account/Edit', '/Account/Delete', {});
    const 코드 = await verify('계정 삭제 응답 코드가 302 로 반환된다', 결과.상태, 302);
    const 이동 = await verify('계정 삭제 뒤 이동 주소가 홈(/ 또는 /Home)으로 반환된다', ['/', '/home'].includes(주소경로(결과.위치).toLowerCase()), true);
    await verify('홈으로 302 이동한다', 코드 && 이동, true);
  });

  await test.step('계정 삭제 후 같은 계정으로 게임 로그인', async () => {
    const 응답 = await 게임로그인(request, 계정.아이디, 계정.비밀번호);
    await verify('계정 삭제 뒤 게임 로그인 응답 코드가 200 으로 반환된다', 응답.status(), 200);
  });
});
