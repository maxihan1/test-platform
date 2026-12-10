import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { type 일회용계정, 웹로그인, 일회용계정만들기, 주소경로, 화면받기 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-WEB-069',
  name: 'GET /Account/Delete 호출 시 응답 코드가 기대값과 일치한다',
  apiDoc: 2,
  precondition: ['일회용 계정 웹 로그인 상태'],
  held: '판정 불가 — 버그로 보임: GET /Account/Delete 가 화면 파일이 없어 500 을 준다',
  params: z.object({}),
  expected: z.object({
    응답코드: z.number().describe('응답 코드'),
  }),
});

test(spec, async ({ request, admin, expected }) => {
  let 계정: 일회용계정 = { 가입상태: 0, 아이디: '', 비밀번호: '', 이메일: '', 계정번호: -1 };

  await test.step('일회용 계정 가입 후 웹 로그인', async () => {
    계정 = await 일회용계정만들기(request, admin);
    const 로그인 = await 웹로그인(request, 계정.아이디, 계정.비밀번호);
    await verify('일회용 계정 웹 로그인 뒤 이동 주소가 /Account/Dashboard 로 반환된다', 주소경로(로그인.위치), '/Account/Dashboard', { blocker: true });
  });

  await test.step('GET /Account/Delete 호출', async () => {
    const 화면 = await 화면받기(request, '/Account/Delete');
    await verify('응답 코드가 기대값과 일치한다', 화면.상태, expected.응답코드);
  });
});
