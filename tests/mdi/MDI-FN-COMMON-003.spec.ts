import { defineCase, test, verify } from '@platform/kit';

import { 계정번호 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-003',
  name: "id[]= 두 개로 GET /api/v1/accounts 호출 시 계정 2건이 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음", "시드 계정 hana_photo · minjun_dev 등록 상태"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  let 첫계정 = '';
  let 둘째계정 = '';
  await test.step('시드 계정 hana_photo · minjun_dev 번호 조회', async () => {
    첫계정 = await 계정번호(request, 'hana_photo');
    둘째계정 = await 계정번호(request, 'minjun_dev');
    await verify('준비한 대상 번호가 조회된다', [첫계정, 둘째계정].includes(''), false, { blocker: true });
  });
  await test.step("id[]= 두 개로 GET /api/v1/accounts 호출", async () => {
    const 응답 = await request.get(`/api/v1/accounts?id[]=${첫계정}&id[]=${둘째계정}`);
    const 목록 = (await 응답.json()) as Array<Record<string, unknown>>;
    await verify("계정 2건이 반환된다", 목록.length, 2);
  });
});
