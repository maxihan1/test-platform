import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-OAUTH-015',
  name: "로그인하지 않은 상태로 GET /oauth/authorize 호출 시 응답 코드가 302 이고 Location 이 /auth/sign_in 으로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  await test.step("로그인하지 않은 상태로 GET /oauth/authorize 호출", async () => {
    const 응답 = await request.get('/oauth/authorize?response_type=code&client_id=qa-oauth-015&redirect_uri=urn:ietf:wg:oauth:2.0:oob', { maxRedirects: 0 });
    const 코드 = await verify('인가 요청 응답 코드가 302 로 반환된다', 응답.status(), 302);
    const 위치 = await verify('Location 이 /auth/sign_in 으로 반환된다', new URL(응답.headers()['location'] ?? '', 'http://qa.invalid').pathname, '/auth/sign_in');
    await verify("응답 코드가 302 이고 Location 이 /auth/sign_in 으로 반환된다", 코드 && 위치, true);
  });
});
