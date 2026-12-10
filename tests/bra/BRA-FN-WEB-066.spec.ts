import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 빨간알림있음, 화면받기 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-WEB-066',
  name: 'ErrorMessage 를 채운 뒤 보여 주는 화면 호출 시 본문 위에 빨간 오류 알림이 노출된다',
  apiDoc: 2,
  precondition: ['ErrorMessage 가 든 임시 데이터'],
  held: '보류 — ErrorMessage 를 채우는 동작(채우는 곳은 웹 로그인 실패뿐인데 넣는 값이 비어 있다)',
  params: z.object({
    알림화면경로: z.string().describe('ErrorMessage 를 채운 뒤 보여 주는 화면 경로'),
  }),
  expected: z.object({
    오류알림노출: z.boolean().describe('빨간 오류 알림 노출 여부').default(true),
  }),
});

test(spec, async ({ request, params, expected }) => {
  await test.step('ErrorMessage 를 채운 뒤 보여 주는 화면 호출', async () => {
    const 화면 = await 화면받기(request, params.알림화면경로);
    await verify('본문 위에 빨간 오류 알림이 노출된다', 빨간알림있음(화면.html), expected.오류알림노출);
  });
});
