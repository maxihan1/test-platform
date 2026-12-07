import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-015',
  name: "offset=1 · limit=1 로 GET /api/v1/directory 호출 시 offset=0 · limit=2 의 둘째 계정이 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  let 둘째계정 = '';
  await test.step('offset=0 · limit=2 로 GET /api/v1/directory 호출', async () => {
    const 응답 = await request.get('/api/v1/directory?order=new&offset=0&limit=2');
    const 목록 = (await 응답.json()) as Array<Record<string, unknown>>;
    둘째계정 = String(목록[1]?.id ?? '');
    await verify('디렉터리 계정이 2건 조회된다', 목록.length, 2, { blocker: true });
  });
  await test.step("offset=1 · limit=1 로 GET /api/v1/directory 호출", async () => {
    const 응답 = await request.get('/api/v1/directory?order=new&offset=1&limit=1');
    const 목록 = (await 응답.json()) as Array<Record<string, unknown>>;
    await verify("offset=0 · limit=2 의 둘째 계정이 반환된다", String(목록[0]?.id ?? ''), 둘째계정);
  });
});
