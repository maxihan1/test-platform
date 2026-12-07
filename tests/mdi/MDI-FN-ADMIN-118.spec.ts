import { defineCase, test, verify } from '@platform/kit';

import { 분뒤 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ADMIN-118',
  name: "어드민 키로 start_at · end_at · frequency=day 로 POST /api/v1/admin/retention 호출 시 가입 유지율 배열이 반환된다",
  apiDoc: 1,
  precondition: ["어드민 키 보유"],
  params: null,
  expected: null,
});

test(spec, async ({ admin }) => {
  await test.step("어드민 키로 start_at · end_at · frequency=day 로 POST /api/v1/admin/retention 호출", async () => {
    const 응답 = await admin.post('/api/v1/admin/retention', { data: { start_at: 분뒤(-7 * 24 * 60), end_at: 분뒤(0), frequency: 'day' } });
    await verify("가입 유지율 배열이 반환된다", Array.isArray(await 응답.json()), true);
  });
});
