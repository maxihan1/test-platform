import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { type 일회용계정, 웹로그인, 일회용계정만들기, 정보수정제출, 주소경로 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-WEB-047',
  name: 'POST /Account/Edit 로 이메일 "not-an-email" 저장 시 "/Account/Dashboard" 로 302 이동한다',
  apiDoc: 2,
  precondition: ['일회용 계정 웹 로그인 상태'],
  params: z.object({
    새이메일: z.string().describe('저장할 이메일 — 이메일 형식이 아닌 아무 글이면 같은 결과').default('not-an-email'),
  }),
  expected: z.object({}),
});

test(spec, async ({ request, admin, params }) => {
  let 계정: 일회용계정 = { 가입상태: 0, 아이디: '', 비밀번호: '', 이메일: '', 계정번호: -1 };

  await test.step('일회용 계정 가입 후 웹 로그인', async () => {
    계정 = await 일회용계정만들기(request, admin);
    const 로그인 = await 웹로그인(request, 계정.아이디, 계정.비밀번호);
    await verify('일회용 계정 웹 로그인 뒤 이동 주소가 /Account/Dashboard 로 반환된다', 주소경로(로그인.위치), '/Account/Dashboard', { blocker: true });
  });

  await test.step('POST /Account/Edit 로 이메일 "not-an-email" 저장', async () => {
    const 결과 = await 정보수정제출(request, params.새이메일);
    const 코드 = await verify('정보 수정 응답 코드가 302 로 반환된다', 결과.상태, 302);
    const 이동 = await verify('정보 수정 뒤 이동 주소가 /Account/Dashboard 로 반환된다', 주소경로(결과.위치), '/Account/Dashboard');
    await verify('"/Account/Dashboard" 로 302 이동한다', 코드 && 이동, true);
  });
});
