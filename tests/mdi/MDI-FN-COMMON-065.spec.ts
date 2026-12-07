import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리, 내계정 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-065',
  name: "같은 41자 display_name 을 Accept-Language: ko · en 으로 각각 PATCH 시 두 응답의 description 이 서로 다른 문구로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 원래이름 = '';
  await test.step('내 계정 표시 이름 조회', async () => {
    const 나 = await 내계정(request, params.user1Password);
    원래이름 = typeof 나.body.display_name === 'string' ? 나.body.display_name : '';
    await verify('내 계정이 조회된다', 나.status, 200, { blocker: true });
  });
  let 바뀜 = false;
  try {
    await test.step("같은 41자 display_name 을 Accept-Language: ko · en 으로 각각 PATCH", async () => {
      const 설명 = async (언어: string): Promise<unknown> => {
        const 응답 = await request.patch('/api/v1/accounts/update_credentials', {
          headers: { ...인증머리(params.user1Password), 'Accept-Language': 언어 },
          data: { display_name: '가'.repeat(41) },
        });
        바뀜 = 바뀜 || 응답.status() === 200;
        const 몸 = (await 응답.json()) as Record<string, unknown>;
        return (몸.details as Record<string, Array<Record<string, unknown>>> | undefined)?.display_name?.[0]?.description;
      };
      const 한국어 = await 설명('ko');
      const 영어 = await 설명('en');
      await verify('두 응답의 description 이 문구로 조회된다', typeof 한국어 === 'string' && typeof 영어 === 'string', true, { blocker: true });
      await verify("두 응답의 description 이 서로 다른 문구로 반환된다", 한국어 !== 영어, true);
    });
  } finally {
    if (바뀜) await request.patch('/api/v1/accounts/update_credentials', { headers: 인증머리(params.user1Password), data: { display_name: 원래이름 } });
  }
});
