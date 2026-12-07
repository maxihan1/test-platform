import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-TL-004',
  name: "local=true 로 GET /api/v1/timelines/public 호출 시 모든 글의 계정 acct 에 도메인이 붙지 않는다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  await test.step('local=true 로 GET /api/v1/timelines/public 호출', async () => {
    const 응답 = await request.get('/api/v1/timelines/public?local=true&limit=40');
    const 몸 = (await 응답.json().catch(() => null)) as unknown;
    const 글들 = (Array.isArray(몸) ? 몸 : []) as Record<string, unknown>[];
    await verify('로컬 공개 글이 1건 이상 반환된다', 글들.length >= 1, true);
    await verify('모든 글의 계정 acct 에 도메인이 붙지 않는다', 글들.every((g) => !String((g.account as Record<string, unknown> | undefined)?.acct ?? '@').includes('@')), true);
  });
});
