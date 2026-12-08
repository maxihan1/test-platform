import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 꼬리표 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-AUTH-038',
  name: 'GET /opsapi/summary 를 틀린 고정 운영 키로 호출 시 본문 없는 401 응답이 반환된다',
  apiDoc: 2,
  techniques: ['동등 분할'],
  held: '보류 — 틀린 키를 실을 헤더 이름(케이스에 적을 수 없는 비밀값이다)',
  precondition: ['운영자 로그인 전 상태'],
  params: z.object({
    키헤더: z.string().describe('고정 운영 키를 싣는 헤더 이름'),
  }),
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(401),
  }),
});

test(spec, async ({ request, params, expected }) => {
  await test.step('GET /opsapi/summary 를 틀린 고정 운영 키로 호출', async () => {
    const 응답 = await request.get('/opsapi/summary', { headers: { [params.키헤더]: `qa-틀린키-${꼬리표()}` } });
    const 코드 = await verify('대시보드 응답 코드가 401 로 반환된다', 응답.status(), expected.응답코드);
    const 본문 = await verify('대시보드 응답 본문이 빈 글로 반환된다', await 응답.text(), '');
    await verify('본문 없는 401 응답이 반환된다', 코드 && 본문, true);
  });
});
