import { defineCase, test, verify } from '@platform/kit';

import { 계정번호, 줄목록 } from './helpers/api.helper.js';
import { 응답읽기 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COLL-010',
  name: "hana_photo 번호로 토큰 없이 GET /api/v1/accounts/{account_id}/collections 호출 시 모든 컬렉션의 discoverable 이 true 로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  let 계정 = '';
  await test.step("hana_photo 계정 번호 조회", async () => {
    계정 = await 계정번호(request, 'hana_photo');
    await verify('hana_photo 계정 번호가 조회된다', 계정 === '', false, { blocker: true });
  });
  await test.step("hana_photo 번호로 토큰 없이 GET /api/v1/accounts/{account_id}/collections 호출", async () => {
    const 받은 = await 응답읽기(await request.get(`/api/v1/accounts/${계정}/collections`));
    const 묶음 = Array.isArray(받은.body.collections) ? 줄목록({ items: 받은.body.collections }) : null;
    await verify('hana_photo 컬렉션이 1건 이상 반환된다', (묶음 ?? []).length >= 1, true, { blocker: true });
    const 숨은 = (묶음 ?? []).filter((c) => c.discoverable !== true).map((c) => String(c.name));
    await verify("모든 컬렉션의 discoverable 이 true 로 반환된다", 숨은.join(', '), '');
  });
});
