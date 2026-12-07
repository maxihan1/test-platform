import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-OAUTH-028',
  name: "토큰 없이 GET /.well-known/oauth-authorization-server 호출 시 응답에 scopes_supported 목록이 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  await test.step("토큰 없이 GET /.well-known/oauth-authorization-server 호출", async () => {
    const 응답 = await request.get('/.well-known/oauth-authorization-server');
    const 몸 = (await 응답.json()) as { scopes_supported?: unknown };
    await verify("응답에 scopes_supported 목록이 반환된다", Array.isArray(몸.scopes_supported), true);
  });
});
