import { defineCase, test, verify } from '@platform/kit';

import { 분뒤 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ADMIN-116',
  name: "어드민 키로 keys[]=languages · start_at · end_at 으로 POST /api/v1/admin/dimensions 호출 시 응답에 languages 차원이 반환된다",
  apiDoc: 1,
  precondition: ["어드민 키 보유"],
  params: null,
  expected: null,
});

test(spec, async ({ admin }) => {
  await test.step("어드민 키로 keys[]=languages · start_at · end_at 으로 POST /api/v1/admin/dimensions 호출", async () => {
    const 응답 = await admin.post('/api/v1/admin/dimensions', { data: { keys: ['languages'], start_at: 분뒤(-7 * 24 * 60), end_at: 분뒤(0) } });
    const 목록 = (await 응답.json()) as Array<Record<string, unknown>>;
    await verify("응답에 languages 차원이 반환된다", 목록.some((차원) => 차원.key === 'languages'), true);
  });
});
