import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리, 줄목록 } from './helpers/api.helper.js';
import { 응답읽기 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-SEARCH-002',
  name: "type=accounts · offset=1 로 GET /api/v2/search 호출 시 offset=0 의 둘째 계정이 첫 계정으로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    검색어: z.string().min(1).describe('검색어 — 계정이 2건 이상 찾아지는 낱말').default('qa'),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  const 머리 = 인증머리(params.user1Password);
  const 주소 = `/api/v2/search?type=accounts&q=${encodeURIComponent(params.검색어)}`;
  let 둘째 = '';
  await test.step("offset=0 검색 결과 조회", async () => {
    const 계정들 = 줄목록({ items: (await 응답읽기(await request.get(`${주소}&offset=0`, { headers: 머리 }))).body.accounts });
    둘째 = typeof 계정들[1]?.id === 'string' ? 계정들[1].id : '';
    await verify('검색 결과 계정이 2건 이상 반환된다', 계정들.length >= 2, true, { blocker: true });
  });
  await test.step("type=accounts · offset=1 로 GET /api/v2/search 호출", async () => {
    const 계정들 = 줄목록({ items: (await 응답읽기(await request.get(`${주소}&offset=1`, { headers: 머리 }))).body.accounts });
    await verify("offset=0 의 둘째 계정이 첫 계정으로 반환된다", 계정들[0]?.id, 둘째);
  });
});
