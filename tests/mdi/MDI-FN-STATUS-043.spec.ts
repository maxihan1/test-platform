import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 글지우기, 내계정 } from './helpers/api.helper.js';
import { 글동작, 고정글수 } from './helpers/status.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-043',
  name: "고정 글 4개 상태에서 5번째 글 고정 시 5번째 글의 pinned 가 true 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    고정순번: z.number().int().describe('고정할 글 순번 — 1~5번째').default(5),
  }),
  expected: null,
  techniques: ['경계값 분석'],
});

test(spec, async ({ request, params }) => {
  let 나 = '';
  let 대상 = '';
  const 만든글들: string[] = [];
  const 목표 = params.고정순번 - 1;
  try {
    await test.step('고정 글 4개 준비', async () => {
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
      await verify('고정 글 수가 고정할 순번보다 1개 적게 준비된다', await 고정글수(request, params.user1Password, 나), 목표, { blocker: true });
    });
    await test.step('대상 글 작성', async () => {
      const 만든 = await 글쓰기(request, params.user1Password, { status: 고유이름('pin'), visibility: 'unlisted' });
      대상 = 만든.id;
      if (대상 !== '') 만든글들.push(대상);
      await verify('고정할 대상 글이 작성된다', 대상 !== '', true, { blocker: true });
    });
    await test.step('고정 글 4개 상태에서 5번째 글 고정', async () => {
      const 동작 = await 글동작(request, params.user1Password, 대상, 'pin');
      await verify('5번째 글의 pinned 가 true 로 반환된다', 동작.body.pinned, true);
    });
  } finally {
    for (const 번호 of 만든글들) await 글지우기(request, params.user1Password, 번호);
  }
});
