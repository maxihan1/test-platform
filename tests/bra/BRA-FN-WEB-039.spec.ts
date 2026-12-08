import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { type 일회용계정, 웹로그인, 일회용계정만들기, 주소경로 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-WEB-039',
  name: '틀린 비밀번호로 여러 번 실패한 일회용 계정으로 POST /Account/Login 호출 시 "/Account/Dashboard" 로 302 이동한다',
  apiDoc: 2,
  precondition: ['일회용 계정 가입 상태', '틀린 비밀번호로 5번 웹 로그인 실패 상태'],
  params: z.object({
    틀린횟수: z.number().int().min(1).max(10).describe('틀린 비밀번호 웹 로그인 횟수 — 1~10 이면 같은 결과').default(5),
  }),
  expected: z.object({}),
});

test(spec, async ({ request, admin, params }) => {
  let 계정: 일회용계정 = { 가입상태: 0, 아이디: '', 비밀번호: '', 이메일: '', 계정번호: -1 };

  await test.step('일회용 계정 가입', async () => {
    계정 = await 일회용계정만들기(request, admin);
    await verify('일회용 계정 가입 응답 코드가 302 로 반환된다', 계정.가입상태, 302, { blocker: true });
  });

  await test.step('틀린 비밀번호로 웹 로그인 반복', async () => {
    let 실패 = 0;
    for (let 회차 = 0; 회차 < params.틀린횟수; 회차 += 1) {
      const 결과 = await 웹로그인(request, 계정.아이디, `${계정.비밀번호}-wrong`);
      if (주소경로(결과.위치) !== '/Account/Dashboard') 실패 += 1;
    }
    await verify('틀린 비밀번호 웹 로그인이 정한 횟수만큼 실패한다', 실패, params.틀린횟수, { blocker: true });
  });

  await test.step('POST /Account/Login 을 맞는 비밀번호로 호출', async () => {
    const 결과 = await 웹로그인(request, 계정.아이디, 계정.비밀번호);
    const 코드 = await verify('로그인 응답 코드가 302 로 반환된다', 결과.상태, 302);
    const 이동 = await verify('로그인 뒤 이동 주소가 /Account/Dashboard 로 반환된다', 주소경로(결과.위치), '/Account/Dashboard');
    await verify('"/Account/Dashboard" 로 302 이동한다', 코드 && 이동, true);
  });
});
