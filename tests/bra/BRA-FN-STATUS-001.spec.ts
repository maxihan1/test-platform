import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 본문읽기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-STATUS-001',
  name: 'GET /api/serverstatus 를 인증 없이 호출 시 maintenance · notices · serverTime 이 든 200 응답이 반환된다',
  apiDoc: 2,
  precondition: ['비로그인 상태'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
  }),
});

test(spec, async ({ request, expected }) => {
  await test.step('GET /api/serverstatus 를 인증 없이 호출', async () => {
    const 응답 = await request.get('/api/serverstatus');
    const 값 = await 본문읽기(응답);
    const 코드 = await verify('서버 상태 응답 코드가 200 으로 반환된다', 응답.status(), expected.응답코드);
    const 점검 = await verify('응답에 maintenance 가 반환된다', 'maintenance' in 값, true);
    const 공지 = await verify('응답에 notices 가 반환된다', Array.isArray(값.notices), true);
    const 시각 = await verify('응답에 serverTime 이 반환된다', typeof 값.serverTime === 'string', true);
    await verify('maintenance · notices · serverTime 이 든 200 응답이 반환된다', 코드 && 점검 && 공지 && 시각, true);
  });
});
