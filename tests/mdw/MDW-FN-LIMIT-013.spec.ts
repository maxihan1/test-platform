import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { IP헤더, 시험IP, 한도까지보내기, 한도문구 } from './helpers/rate-limit.helper.js';
import { 가입요청 } from './helpers/account.helper.js';
import { 화면으로로그인 } from './helpers/login.helper.js';

export const spec = defineCase({
  tcId: 'MDW-FN-LIMIT-013',
  name: '10분 안에 같은 계정으로 이메일 변경 요청 6번 보내기 시 6번째 이메일 변경 요청이 429 "요청 횟수 제한에 도달했습니다"로 제한된다',
  precondition: ['이메일 확인 전 신규 가입 계정 로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 머리 = IP헤더(시험IP());

  await test.step('이메일 확인 전 신규 가입 계정으로 로그인', async () => {
    const 계정 = await 가입요청(page);
    await 화면으로로그인(page, 계정.이메일, 계정.암호);
    await verify('[수신함 확인하기] 화면으로 이동한다', new URL(page.url()).pathname, '/auth/setup', { blocker: true });
  });

  await test.step('같은 계정으로 이메일 변경 요청 6번 보내기', async () => {
    const 결과 = await 한도까지보내기(5, 600, () => page.request.put('/auth/setup', { headers: 머리, form: { 'user[email]': '' }, maxRedirects: 0 }));
    await verify('5번째 이메일 변경 요청까지 제한되지 않는다', 결과.안에서제한된수, 0);
    const 상태 = await verify('6번째 이메일 변경 요청의 응답 코드가 429 다', 결과.넘긴상태, 429);
    const 문구 = await verify('6번째 이메일 변경 요청에 "요청 횟수 제한에 도달했습니다" 문구가 응답된다', 결과.넘긴글, 한도문구);
    await verify('6번째 이메일 변경 요청이 429 "요청 횟수 제한에 도달했습니다"로 제한된다', 상태 && 문구, true);
  });
});
