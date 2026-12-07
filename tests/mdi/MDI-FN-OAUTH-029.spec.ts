import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-OAUTH-029',
  name: "토큰 없이 GET /.well-known/oauth-authorization-server 호출 시 Cache-Control 헤더가 max-age=0, private, must-revalidate 로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  await test.step("토큰 없이 GET /.well-known/oauth-authorization-server 호출", async () => {
    const 응답 = await request.get('/.well-known/oauth-authorization-server');
    await verify("Cache-Control 헤더가 max-age=0, private, must-revalidate 로 반환된다", 응답.headers()['cache-control'], 'max-age=0, private, must-revalidate');
  });
});
