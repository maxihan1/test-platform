import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 화면받기 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-WEB-065',
  name: 'GET /Authentication 호출 시 인증 인덱스 화면이 200 으로 반환된다',
  apiDoc: 2,
  precondition: ['비로그인 상태'],
  held: '판정 불가 — 버그로 보임: GET /Authentication 이 화면 파일이 없어 500 이다',
  params: z.object({}),
  expected: z.object({
    응답코드: z.number().describe('인증 인덱스 화면 응답 코드'),
  }),
});

test(spec, async ({ request, expected }) => {
  await test.step('GET /Authentication 호출', async () => {
    const 결과 = await 화면받기(request, '/Authentication');
    await verify('인증 인덱스 화면이 200 으로 반환된다', 결과.상태, expected.응답코드);
  });
});
