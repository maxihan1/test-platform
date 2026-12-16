import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 목록조회 } from './helpers/api.helper.js';
import { type 일회용계정, 새아이디, 웹로그인, 일회용계정만들기, 정보수정제출, 주소경로 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-WEB-068',
  name: 'POST /Account/Edit 를 다른 일회용 계정 Id 로 제출 시 다른 계정 이메일 변경 여부가 기대값과 일치한다',
  apiDoc: 2,
  precondition: ['일회용 계정 웹 로그인 상태'],
  techniques: ['동등 분할'],
  held: '판정 불가 — 버그로 보임: 다른 계정 Id 로 정보 수정을 제출하면 그 계정 이메일이 변경된다',
  params: z.object({}),
  expected: z.object({
    다른계정이메일변경: z.boolean().describe('다른 계정 이메일 변경 여부'),
  }),
});

test(spec, async ({ request, admin, expected }) => {
  const 빈계정: 일회용계정 = { 가입상태: 0, 아이디: '', 비밀번호: '', 이메일: '', 계정번호: -1 };
  let 내계정 = 빈계정;
  let 다른계정 = 빈계정;
  const 새이메일 = `${새아이디()}@example.invalid`;

  await test.step('일회용 계정 2개 가입 후 첫 계정 웹 로그인', async () => {
    내계정 = await 일회용계정만들기(request, admin);
    다른계정 = await 일회용계정만들기(request, admin);
    await verify('다른 일회용 계정 번호가 조회된다', 다른계정.계정번호 > 0, true, { blocker: true });
    const 로그인 = await 웹로그인(request, 내계정.아이디, 내계정.비밀번호);
    await verify('첫 계정 웹 로그인 뒤 이동 주소가 /Account/Dashboard 로 반환된다', 주소경로(로그인.위치), '/Account/Dashboard', { blocker: true });
  });

  await test.step('POST /Account/Edit 를 다른 일회용 계정 Id 로 제출', async () => {
    await 정보수정제출(request, 새이메일, 다른계정.계정번호);
    const { 값 } = await 목록조회(admin, `/opsapi/users/${다른계정.계정번호}`);
    await verify('다른 계정 이메일 변경 여부가 기대값과 일치한다', 값.email === 새이메일, expected.다른계정이메일변경);
  });
});
