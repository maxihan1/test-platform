import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 글지우기, 내계정 } from './helpers/api.helper.js';
import { 글동작, 고정글수 } from './helpers/status.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-110',
  name: "고정 글 5개 상태에서 6번째 글 고정 시 응답 코드가 422 이고 error 에 \"이미 너무 많은 게시물을 고정했습니다\" 가 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  let 나 = '';
  let 대상 = '';
  const 만든글들: string[] = [];
  const 목표 = 5;
  try {
    await test.step('고정 글 5개 준비', async () => {
      나 = (await 내계정(request, params.user1Password)).id;
      await verify('내 계정 번호가 조회된다', 나 !== '', true, { blocker: true });
      let 고정수 = await 고정글수(request, params.user1Password, 나);
      while (고정수 < 목표) {
        const 만든 = await 글쓰기(request, params.user1Password, { status: 고유이름('pin'), visibility: 'unlisted' });
        if (만든.id === '') break;
        만든글들.push(만든.id);
        const 고정 = await 글동작(request, params.user1Password, 만든.id, 'pin');
        if (고정.status !== 200) break;
        고정수 += 1;
      }
      await verify('고정 글이 5개로 준비된다', await 고정글수(request, params.user1Password, 나), 목표, { blocker: true });
    });
    await test.step('대상 글 작성', async () => {
      const 만든 = await 글쓰기(request, params.user1Password, { status: 고유이름('pin'), visibility: 'unlisted' });
      대상 = 만든.id;
      if (대상 !== '') 만든글들.push(대상);
      await verify('고정할 대상 글이 작성된다', 대상 !== '', true, { blocker: true });
    });
    await test.step('고정 글 5개 상태에서 6번째 글 고정', async () => {
      const 만든 = await 글동작(request, params.user1Password, 대상, 'pin');
      const 코드 = await verify('고정 응답 코드가 422 로 반환된다', 만든.status, 422);
      const 오류 = await verify('error 에 "이미 너무 많은 게시물을 고정했습니다" 가 반환된다', String(만든.body.error ?? '').includes('이미 너무 많은 게시물을 고정했습니다'), true);
      await verify('응답 코드가 422 이고 error 에 "이미 너무 많은 게시물을 고정했습니다" 가 반환된다', 코드 && 오류, true);
    });
  } finally {
    for (const 번호 of 만든글들) await 글지우기(request, params.user1Password, 번호);
  }
});
