import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { IP헤더, 시험IP, 한도까지보내기, 한도문구 } from './helpers/rate-limit.helper.js';
import { 신규계정로그인 } from './helpers/account.helper.js';

export const spec = defineCase({
  tcId: 'MDW-FN-LIMIT-010',
  name: '10분 안에 같은 계정으로 암호 변경 요청 11번 보내기 시 11번째 암호 변경 요청이 429 "요청 횟수 제한에 도달했습니다"로 제한된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 머리 = IP헤더(시험IP());

  await test.step('신규 가입 계정으로 로그인', async () => {
    const 계정 = await 신규계정로그인(page, params.adminId, params.adminPassword);
    await verify('신규 가입 계정으로 로그인된다', 계정.사용자명.length > 0, true, { blocker: true });
  });

  await test.step('같은 계정으로 암호 변경 요청 11번 보내기', async () => {
    const 결과 = await 한도까지보내기(10, 600, () => page.request.put('/auth', { headers: 머리, form: { 'user[current_password]': 'wrong-password' }, maxRedirects: 0 }));
    await verify('10번째 암호 변경 요청까지 제한되지 않는다', 결과.안에서제한된수, 0);
    const 상태 = await verify('11번째 암호 변경 요청의 응답 코드가 429 다', 결과.넘긴상태, 429);
    const 문구 = await verify('11번째 암호 변경 요청에 "요청 횟수 제한에 도달했습니다" 문구가 응답된다', 결과.넘긴글, 한도문구);
    await verify('11번째 암호 변경 요청이 429 "요청 횟수 제한에 도달했습니다"로 제한된다', 상태 && 문구, true);
  });
});
