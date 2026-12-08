import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { type 일회용계정, 새아이디, 웹로그인, 일회용계정만들기, 정보수정제출, 주소경로, 화면글, 화면받기 } from './helpers/web.helper.js';
import { 목록조회 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-WEB-046',
  name: 'POST /Account/Edit 로 새 이메일 저장 시 "Profile updated successfully!" 알림의 대시보드로 이동한다',
  apiDoc: 2,
  precondition: ['일회용 계정 웹 로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ request, admin }) => {
  let 계정: 일회용계정 = { 가입상태: 0, 아이디: '', 비밀번호: '', 이메일: '', 계정번호: -1 };

  const 새이메일 = `${새아이디()}@example.invalid`;

  await test.step('일회용 계정 가입 후 웹 로그인', async () => {
    계정 = await 일회용계정만들기(request, admin);
    const 로그인 = await 웹로그인(request, 계정.아이디, 계정.비밀번호);
    await verify('일회용 계정 웹 로그인 뒤 이동 주소가 /Account/Dashboard 로 반환된다', 주소경로(로그인.위치), '/Account/Dashboard', { blocker: true });
  });

  await test.step('POST /Account/Edit 로 새 이메일 저장', async () => {
    const 결과 = await 정보수정제출(request, 새이메일);
    const 코드 = await verify('정보 수정 응답 코드가 302 로 반환된다', 결과.상태, 302);
    const 이동 = await verify('정보 수정 뒤 이동 주소가 /Account/Dashboard 로 반환된다', 주소경로(결과.위치), '/Account/Dashboard');
    const 대시보드 = await 화면받기(request, '/Account/Dashboard');
    const 알림 = await verify('대시보드에 "Profile updated successfully!" 알림이 반환된다', 화면글(대시보드.html).includes('Profile updated successfully!'), true);
    await verify('"Profile updated successfully!" 알림의 대시보드로 이동한다', 코드 && 이동 && 알림, true);
  });

  await test.step('일회용 계정 상세 조회', async () => {
    const { 값 } = await 목록조회(admin, `/opsapi/users/${계정.계정번호}`);
    await verify('계정 상세의 이메일이 새 이메일로 변경된다', 값.email, 새이메일);
  });
});
