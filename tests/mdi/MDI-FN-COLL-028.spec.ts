import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 컬렉션만들기, 컬렉션지우기 } from './helpers/api.helper.js';
import { 컬렉션넣을계정번호들 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COLL-028',
  name: "account_ids[] 26개로 컬렉션 만들기 시 422 응답의 error 안에 error 와 details 가 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  let 계정들: string[] = [];
  let 번호 = '';
  try {
    await test.step("넣을 계정 26개 준비", async () => {
      계정들 = await 컬렉션넣을계정번호들(request, params.user1Password, 26);
      await verify('넣을 계정 26개가 준비된다', 계정들.length, 26, { blocker: true });
    });
    await test.step("account_ids[] 26개로 컬렉션 만들기", async () => {
      const 만든 = await 컬렉션만들기(request, params.user1Password, { name: 고유이름('coll'), sensitive: false, discoverable: true, account_ids: 계정들 });
      번호 = 만든.id;
      const 안쪽 = 만든.body.error;
      const 감쌈 = typeof 안쪽 === 'object' && 안쪽 !== null ? Object.keys(안쪽) : [];
      const 코드 = await verify('상태 코드가 422 로 반환된다', 만든.status, 422);
      const 오류 = await verify('error 안에 error 가 포함된다', 감쌈.includes('error'), true);
      const 상세 = await verify('error 안에 details 가 포함된다', 감쌈.includes('details'), true);
      await verify("422 응답의 error 안에 error 와 details 가 반환된다", 코드 && 오류 && 상세, true);
    });
  } finally {
    await 컬렉션지우기(request, params.user1Password, 번호);
  }
});
