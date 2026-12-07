import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리, 고유이름, 계정번호, 컬렉션만들기, 컬렉션지우기 } from './helpers/api.helper.js';
import { 컬렉션항목넣기 } from './helpers/admin.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-044',
  name: "남의 컬렉션을 PATCH /api/v1/collections/{id} 로 수정 시 PATCH /api/v1/collections/{id} 응답 코드가 403 으로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유", "두 번째 사용자 컬렉션 1건 · 항목 1건 등록 상태"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    user2Password: z.string().describe('두 번째 사용자 토큰').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  let 컬렉션 = '';
  let 항목 = '';
  try {
    await test.step('두 번째 사용자 컬렉션 만들기 후 qa_feat_01 추가', async () => {
      컬렉션 = (await 컬렉션만들기(request, params.user2Password, { name: 고유이름('남의'), sensitive: false, discoverable: true })).id;
      const 넣을계정 = await 계정번호(request, 'qa_feat_01');
      항목 = 컬렉션 === '' || 넣을계정 === '' ? '' : (await 컬렉션항목넣기(request, params.user2Password, 컬렉션, 넣을계정)).id;
      await verify('준비한 대상 번호가 조회된다', [컬렉션, 항목].includes(''), false, { blocker: true });
    });
    await test.step("남의 컬렉션을 PATCH /api/v1/collections/{id} 로 수정", async () => {
      const 응답 = await request.patch(`/api/v1/collections/${컬렉션}`, { headers: 인증머리(params.user1Password), data: { name: 'qa-남의 컬렉션 수정 시도' } });
      await verify("PATCH /api/v1/collections/{id} 응답 코드가 403 으로 반환된다", 응답.status(), 403);
      const 몸 = (await 응답.json()) as Record<string, unknown>;
      await verify("응답의 error 가 \"This action is not allowed\" 로 반환된다", 몸.error, 'This action is not allowed');
    });
    await test.step("남의 컬렉션을 DELETE /api/v1/collections/{id} 로 삭제", async () => {
      const 응답 = await request.delete(`/api/v1/collections/${컬렉션}`, { headers: 인증머리(params.user1Password) });
      await verify("DELETE /api/v1/collections/{id} 응답 코드가 403 으로 반환된다", 응답.status(), 403);
    });
    await test.step("남의 컬렉션에 POST /api/v1/collections/{collection_id}/items 로 계정 추가", async () => {
      const 추가할계정 = await 계정번호(request, 'minjun_dev');
      const 응답 = await request.post(`/api/v1/collections/${컬렉션}/items`, { headers: 인증머리(params.user1Password), data: { account_id: 추가할계정 } });
      await verify("POST /api/v1/collections/{collection_id}/items 응답 코드가 403 으로 반환된다", 응답.status(), 403);
    });
    await test.step("남의 컬렉션 항목을 DELETE /api/v1/collections/{collection_id}/items/{id} 로 제거", async () => {
      const 응답 = await request.delete(`/api/v1/collections/${컬렉션}/items/${항목}`, { headers: 인증머리(params.user1Password) });
      await verify("DELETE /api/v1/collections/{collection_id}/items/{id} 응답 코드가 403 으로 반환된다", 응답.status(), 403);
    });
    await test.step("내가 들지 않은 컬렉션 항목에 POST /api/v1/collections/{collection_id}/items/{id}/revoke 호출", async () => {
      const 응답 = await request.post(`/api/v1/collections/${컬렉션}/items/${항목}/revoke`, { headers: 인증머리(params.user1Password) });
      await verify("POST /api/v1/collections/{collection_id}/items/{id}/revoke 응답 코드가 403 으로 반환된다", 응답.status(), 403);
    });
  } finally {
    await 컬렉션지우기(request, params.user2Password, 컬렉션);
  }
});
