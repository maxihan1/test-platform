import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 글지우기 } from './helpers/api.helper.js';
import { 투표하기 } from './helpers/status.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-POLL-004',
  name: "이미 투표한 단일 선택 설문에 다시 투표 시 응답 코드가 422 이고 error 에 \"이미 참여한 설문\" 이 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    user2Password: z.string().describe('두 번째 사용자 토큰').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  let 글 = '';
  let 설문 = '';
  try {
    await test.step('두 번째 사용자 설문 글 작성', async () => {
      const 만든 = await 글쓰기(request, params.user2Password, { status: 고유이름('poll'), poll: { options: ['가', '나'], expires_in: 86400 }, visibility: 'unlisted' });
      글 = 만든.id;
      const 설문칸 = (만든.body.poll ?? {}) as Record<string, unknown>;
      설문 = typeof 설문칸.id === 'string' ? 설문칸.id : '';
      await verify('두 번째 사용자 설문 글이 작성된다', 설문 !== '', true, { blocker: true });
    });
    await test.step('두 번째 사용자 설문에 첫 투표', async () => {
      const 첫투표 = await 투표하기(request, params.user1Password, 설문, [0]);
      await verify('첫 투표 응답 코드가 200 으로 반환된다', 첫투표.status, 200, { blocker: true });
    });
    await test.step('이미 투표한 단일 선택 설문에 다시 투표', async () => {
      const 투표 = await 투표하기(request, params.user1Password, 설문, [1]);
      const 코드 = await verify('투표 응답 코드가 422 로 반환된다', 투표.status, 422);
      const 오류 = await verify('error 에 "이미 참여한 설문" 이 반환된다', String(투표.body.error ?? '').includes('이미 참여한 설문'), true);
      await verify('응답 코드가 422 이고 error 에 "이미 참여한 설문" 이 반환된다', 코드 && 오류, true);
    });
  } finally {
    await 글지우기(request, params.user2Password, 글);
  }
});
