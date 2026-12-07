import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 컬렉션만들기, 컬렉션지우기 } from './helpers/api.helper.js';
import { 내컬렉션이름들 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COLL-026',
  name: "컬렉션 10개 상태에서 11번째 컬렉션 만들기 시 11번째 컬렉션이 만들어지지 않는다",
  apiDoc: 1,
  precondition: ["홈이 빈 계정 토큰 보유"],
  params: z.object({
    emptyPassword: z.string().describe('홈이 빈 계정 토큰').optional().meta({ secret: true, account: '홈이 빈 계정' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  const 만든번호: string[] = [];
  try {
    await test.step("컬렉션 10개 채우기", async () => {
      const 있던수 = (await 내컬렉션이름들(request, params.emptyPassword)).length;
      const 만든들 = await Promise.all(Array.from({ length: Math.max(0, 10 - 있던수) }, () => 컬렉션만들기(request, params.emptyPassword, { name: 고유이름('coll-fill'), sensitive: false, discoverable: true })));
      만든번호.push(...만든들.map((m) => m.id).filter((id) => id !== ''));
      await verify('컬렉션이 10개 등록된다', (await 내컬렉션이름들(request, params.emptyPassword)).length, 10, { blocker: true });
    });
    await test.step("컬렉션 10개 상태에서 11번째 컬렉션 만들기", async () => {
      const 이름 = 고유이름('coll-over');
      const 만든 = await 컬렉션만들기(request, params.emptyPassword, { name: 이름, sensitive: false, discoverable: true });
      if (만든.id !== '') 만든번호.push(만든.id);
      await verify("11번째 컬렉션이 만들어지지 않는다", (await 내컬렉션이름들(request, params.emptyPassword)).includes(이름), false);
    });
  } finally {
    await Promise.all(만든번호.map((번호) => 컬렉션지우기(request, params.emptyPassword, 번호)));
  }
});
