import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 화면받기 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-WEB-070',
  name: 'GET /Authentication 호출 시 응답 코드가 기대값과 일치한다',
  apiDoc: 2,
  precondition: ['비로그인 상태'],
  held: '판정 불가 — 버그로 보임: GET /Authentication 이 화면 파일이 없어 500 을 준다',
  params: z.object({}),
  expected: z.object({
    응답코드: z.number().describe('응답 코드'),
  }),
});

test(spec, async ({ request, expected }) => {
  await test.step('GET /Authentication 호출', async () => {
    const 화면 = await 화면받기(request, '/Authentication');
    await verify('응답 코드가 기대값과 일치한다', 화면.상태, expected.응답코드);
  });
});
