import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-006',
  name: "GET /api/v1/accounts/lookup?acct=hana_photo 호출 시 계정 id 가 숫자로만 된 문자열로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: z.object({
    계정이름: z.string().min(1).describe('조회할 계정 이름 — 이 서버에 있는 계정').default('hana_photo'),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  await test.step("GET /api/v1/accounts/lookup?acct=hana_photo 호출", async () => {
    const 응답 = await request.get(`/api/v1/accounts/lookup?acct=${encodeURIComponent(params.계정이름)}`);
    const 몸 = (await 응답.json()) as Record<string, unknown>;
    await verify("계정 id 가 숫자로만 된 문자열로 반환된다", typeof 몸.id === 'string' && /^\d+$/.test(몸.id), true);
  });
});
