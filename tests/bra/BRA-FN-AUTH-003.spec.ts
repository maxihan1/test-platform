import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 꼬리표 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-AUTH-003',
  name: 'GET /opsapi/summary 를 틀린 고정 운영 키로 호출 시 본문 없는 401 응답이 반환된다',
  apiDoc: 2,
  precondition: ['비로그인 상태'],
  techniques: ['동등 분할'],
  held: '보류 — 틀린 키를 실을 헤더 이름(케이스에 적지 않는 값이다)',
  params: z.object({
    머리이름: z.string().describe('고정 운영 키를 싣는 요청 머리 이름'),
  }),
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(401),
  }),
});

test(spec, async ({ request, params, expected }) => {
  await test.step('GET /opsapi/summary 를 틀린 고정 운영 키로 호출', async () => {
    const 응답 = await request.get('/opsapi/summary', { headers: { [params.머리이름]: `qa-wrong-${꼬리표()}` } });
    const 코드 = await verify('요약 응답 코드가 401 로 반환된다', 응답.status(), expected.응답코드);
    const 본문 = await verify('요약 응답 본문이 빈 값으로 반환된다', await 응답.text(), '');
    await verify('본문 없는 401 응답이 반환된다', 코드 && 본문, true);
  });
});
