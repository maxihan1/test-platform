import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { IP헤더, 시험IP, 한도까지보내기, 한도문구 } from './helpers/rate-limit.helper.js';

export const spec = defineCase({
  tcId: 'MDW-FN-LIMIT-015',
  name: '15분 안에 같은 IP 에서 비로그인으로 목록 넘기기 요청 301번 보내기 시 301번째 목록 넘기기 요청이 429 "요청 횟수 제한에 도달했습니다"로 제한된다',
  precondition: ['비로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 머리 = IP헤더(시험IP());

  await test.step('같은 IP 에서 비로그인으로 목록 넘기기 요청 301번 보내기', async () => {
    const 결과 = await 한도까지보내기(300, 900, () => page.request.get('/users/hana_photo/followers?page=1', { headers: { ...머리, Accept: 'application/activity+json' } }));
    await verify('300번째 목록 넘기기 요청까지 제한되지 않는다', 결과.안에서제한된수, 0);
    const 상태 = await verify('301번째 목록 넘기기 요청의 응답 코드가 429 다', 결과.넘긴상태, 429);
    const 문구 = await verify('301번째 목록 넘기기 요청에 "요청 횟수 제한에 도달했습니다" 문구가 응답된다', 결과.넘긴글, 한도문구);
    await verify('301번째 목록 넘기기 요청이 429 "요청 횟수 제한에 도달했습니다"로 제한된다', 상태 && 문구, true);
  });
});
