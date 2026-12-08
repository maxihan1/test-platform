import { defineCase, test, verify } from '@platform/kit';

import { 본문읽기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-STATUS-011',
  name: 'GET /api/serverstatus 를 인증 없이 호출 시 serverTime 이 Z 로 끝나는 UTC 시각으로 반환된다',
  apiDoc: 2,
  precondition: ['비로그인 상태'],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  await test.step('GET /api/serverstatus 를 인증 없이 호출', async () => {
    const 값 = await 본문읽기(await request.get('/api/serverstatus'));
    await verify('serverTime 이 Z 로 끝나는 UTC 시각으로 반환된다', /Z$/.test(String(값.serverTime ?? '')), true);
  });
});
