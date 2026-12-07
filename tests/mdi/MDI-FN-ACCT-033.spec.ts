import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호 } from './helpers/api.helper.js';
import { 관계바꾸기 } from './helpers/account.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ACCT-033',
  name: "notifications=true · duration=0 으로 POST /api/v1/accounts/{id}/mute 호출 시 관계의 muting 과 muting_notifications 가 true 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  const 토큰 = params.user1Password;
  let 계정 = '';
  try {
    await test.step('qa_feat_08 계정 번호 조회', async () => {
      계정 = await 계정번호(request, 'qa_feat_08');
      await verify('qa_feat_08 계정 번호가 조회된다', 계정 !== '', true, { blocker: true });
    });
    await test.step("notifications=true · duration=0 으로 POST /api/v1/accounts/{id}/mute 호출", async () => {
      const 관계 = await 관계바꾸기(request, 토큰, 계정, 'mute', { notifications: true, duration: 0 });
      const 뮤트 = await verify('관계의 muting 이 true 로 반환된다', 관계.body.muting, true);
      const 알림 = await verify('관계의 muting_notifications 가 true 로 반환된다', 관계.body.muting_notifications, true);
      await verify("관계의 muting 과 muting_notifications 가 true 로 반환된다", 뮤트 && 알림, true);
    });
  } finally {
    if (계정 !== '') await 관계바꾸기(request, 토큰, 계정, 'unmute');
  }
});
