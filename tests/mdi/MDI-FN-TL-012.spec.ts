import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 글지우기, 내계정, 인증머리 } from './helpers/api.helper.js';
import { 대화찾기, 대화삭제 } from './helpers/status.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-TL-012',
  name: "읽은 대화를 POST /api/v1/conversations/{id}/unread 처리 시 대화의 unread 가 true 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    user2Password: z.string().describe('두 번째 사용자 토큰').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 멘션글 = '';
  let 대화 = '';
  try {
    await test.step('두 번째 사용자가 개인 멘션 보내기', async () => {
      const 받는사람 = (await 내계정(request, params.user1Password)).body.acct;
      await verify('일반 회원 계정 이름이 조회된다', typeof 받는사람 === 'string' && 받는사람 !== '', true, { blocker: true });
      멘션글 = (await 글쓰기(request, params.user2Password, { status: `@${String(받는사람)} ${고유이름('dm')}`, visibility: 'direct' })).id;
      await verify('두 번째 사용자의 개인 멘션 글이 작성된다', 멘션글 !== '', true, { blocker: true });
      const 찾은 = await 대화찾기(request, params.user1Password, 멘션글);
      대화 = typeof 찾은.body.id === 'string' ? 찾은.body.id : '';
      await verify('개인 멘션 대화가 대화 목록에 조회된다', 대화 !== '', true, { blocker: true });
    });
    await test.step('개인 멘션 대화 읽음 처리', async () => {
      const 응답 = await request.post(`/api/v1/conversations/${대화}/read`, { headers: 인증머리(params.user1Password) });
      const 몸 = (await 응답.json().catch(() => ({}))) as Record<string, unknown>;
      await verify('준비 대화의 unread 가 false 로 반환된다', 몸.unread, false, { blocker: true });
    });
    await test.step('읽은 대화를 POST /api/v1/conversations/{id}/unread 처리', async () => {
      const 응답 = await request.post(`/api/v1/conversations/${대화}/unread`, { headers: 인증머리(params.user1Password) });
      const 몸 = (await 응답.json().catch(() => ({}))) as Record<string, unknown>;
      await verify('대화의 unread 가 true 로 반환된다', 몸.unread, true);
    });
  } finally {
    await 대화삭제(request, params.user1Password, 대화);
    await 글지우기(request, params.user2Password, 멘션글);
  }
});
