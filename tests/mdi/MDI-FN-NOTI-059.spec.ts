import { defineCase, test, verify } from '@platform/kit';

import { 응답읽기 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-NOTI-059',
  name: "GET /api/v2/instance 호출 시 configuration.vapid.public_key 가 빈 글이 아닌 값으로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  await test.step("GET /api/v2/instance 호출", async () => {
    const 받은 = await 응답읽기(await request.get('/api/v2/instance'));
    const 설정 = 받은.body.configuration as { vapid?: { public_key?: unknown } } | undefined;
    const 키 = 설정?.vapid?.public_key;
    await verify("configuration.vapid.public_key 가 빈 글이 아닌 값으로 반환된다", typeof 키 === 'string' && 키 !== '', true);
  });
});
