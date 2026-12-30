import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { IP헤더, 시험IP, 한도까지보내기, 한도문구 } from './helpers/rate-limit.helper.js';

export const spec = defineCase({
  tcId: 'MDW-FN-LIMIT-008',
  name: '5분 안에 같은 IP 로 확인 메일 재전송 요청 26번 보내기 시 26번째 확인 메일 재전송 요청이 429 "요청 횟수 제한에 도달했습니다"로 제한된다',
  precondition: ['비로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 머리 = IP헤더(시험IP());


  await test.step('같은 IP 로 확인 메일 재전송 요청 26번 보내기', async () => {
    const 결과 = await 한도까지보내기(25, 300, (차례) => page.request.post('/auth/confirmation', { headers: 머리, form: { 'user[email]': `mdw-limit-${차례}-${Date.now().toString(36)}@maxihan.com` }, maxRedirects: 0 }));
    await verify('25번째 확인 메일 재전송 요청까지 제한되지 않는다', 결과.안에서제한된수, 0);
    const 상태 = await verify('26번째 확인 메일 재전송 요청의 응답 코드가 429 다', 결과.넘긴상태, 429);
    const 문구 = await verify('26번째 확인 메일 재전송 요청에 "요청 횟수 제한에 도달했습니다" 문구가 응답된다', 결과.넘긴글, 한도문구);
    await verify('26번째 확인 메일 재전송 요청이 429 "요청 횟수 제한에 도달했습니다"로 제한된다', 상태 && 문구, true);
  });
});
