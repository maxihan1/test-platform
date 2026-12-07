import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-ACCT-070',
  name: "order=new · local=true 로 GET /api/v1/directory 호출 시 모든 계정의 acct 에 도메인이 붙지 않는다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  await test.step("order=new · local=true 로 GET /api/v1/directory 호출", async () => {
    const 응답 = await request.get('/api/v1/directory?order=new&local=true');
    const 목록 = (await 응답.json()) as { acct?: unknown }[];
    await verify('디렉터리 계정이 1건 이상 반환된다', 목록.length >= 1, true);
    await verify("모든 계정의 acct 에 도메인이 붙지 않는다", 목록.every((계정) => !String(계정.acct).includes('@')), true);
  });
});
