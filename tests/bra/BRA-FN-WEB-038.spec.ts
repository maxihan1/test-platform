import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { type 일회용계정, 웹로그인, 일회용계정만들기, 주소경로, 탭제목 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-WEB-038',
  name: 'POST /Account/Login 을 틀린 비밀번호로 호출 시 오류 알림이 든 로그인 화면이 반환된다',
  apiDoc: 2,
  precondition: ['일회용 계정 가입 상태'],
  techniques: ['동등 분할'],
  held: '판정 불가 — 버그로 보임: 틀린 비밀번호로 웹 로그인하면 오류 알림 없이 같은 로그인 화면이 다시 나온다',
  params: z.object({}),
  expected: z.object({
    오류알림: z.boolean().describe('틀린 비밀번호 로그인 화면 오류 알림 노출 여부'),
  }),
});

test(spec, async ({ request, admin, expected }) => {
  let 계정: 일회용계정 = { 가입상태: 0, 아이디: '', 비밀번호: '', 이메일: '', 계정번호: -1 };


  await test.step('일회용 계정 가입', async () => {
    계정 = await 일회용계정만들기(request, admin);
    await verify('일회용 계정 가입 응답 코드가 302 로 반환된다', 계정.가입상태, 302, { blocker: true });
  });

  await test.step('POST /Account/Login 을 틀린 비밀번호로 호출', async () => {
    const 결과 = await 웹로그인(request, 계정.아이디, `${계정.비밀번호}-wrong`);
    await verify('틀린 비밀번호 로그인이 /Account/Dashboard 로 이동하지 않는다', 주소경로(결과.위치) === '/Account/Dashboard', false);
    const 화면 = await verify('로그인 화면 탭 제목이 "Login - Account Manager" 로 반환된다', 탭제목(결과.html), 'Login - Account Manager');
    const 알림 = await verify('로그인 화면 오류 알림 노출 여부가 기대값과 일치한다', /class="[^"]*\b(alert-danger|text-danger)\b[^"]*"[^>]*>\s*[^<\s]/.test(결과.html), expected.오류알림);
    await verify('오류 알림이 든 로그인 화면이 반환된다', 화면 && 알림, true);
  });
});
