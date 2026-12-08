import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 화면받기 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-WEB-024',
  name: 'ErrorMessage 를 담는 화면 호출 시 본문 위에 빨간 알림이 반환된다',
  apiDoc: 2,
  precondition: ['임시 데이터 ErrorMessage 있음'],
  held: '보류 — ErrorMessage 를 채우는 동작(기획서에 그 동작이 없다)',
  params: z.object({
    알림주소: z.string().describe('ErrorMessage 를 담아 여는 주소'),
  }),
  expected: z.object({}),
});

test(spec, async ({ request, params }) => {
  await test.step('ErrorMessage 를 담는 화면 호출', async () => {
    const 결과 = await 화면받기(request, params.알림주소);
    await verify('본문 위에 빨간 알림이 반환된다', /class="[^"]*\balert-danger\b/.test(결과.html), true);
  });
});
