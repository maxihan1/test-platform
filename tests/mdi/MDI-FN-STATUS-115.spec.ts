import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글여럿지우기, 답글여럿달기, 대화읽기, 이어진답글쓰기 } from './helpers/thread.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-115',
  name: "토큰 없이 42번째 답글의 GET /api/v1/statuses/{id}/context 호출 시 위 대화가 가장 가까운 40건만 반환된다",
  apiDoc: 1,
  precondition: ["컬렉션 주인에게 차단당한 계정 토큰 보유", "한 줄로 이어진 답글 42단계 글타래", "답글 61건이 달린 글"],
  params: z.object({
    blockedPassword: z.string().describe('컬렉션 주인에게 차단당한 계정 토큰').optional().meta({ secret: true, account: '컬렉션 주인에게 차단당한 계정' }),
  }),
  expected: null,
  techniques: ['경계값 분석'],
});

test(spec, async ({ request, params }) => {
  let 줄기: string[] = [];
  let 넓은글 = '';
  let 답글들: string[] = [];
  try {
    await test.step('답글 42단계 글타래와 답글 61건이 달린 글 작성', async () => {
      줄기 = await 이어진답글쓰기(request, params.blockedPassword, 42);
      await verify('이어진 글 42건이 작성된다', 줄기.length, 42, { blocker: true });
      [넓은글 = ''] = await 이어진답글쓰기(request, params.blockedPassword, 1);
      답글들 = await 답글여럿달기(request, params.blockedPassword, 넓은글, 61);
      await verify('한 글에 답글 61건이 작성된다', 답글들.length, 61, { blocker: true });
    });
    await test.step("토큰 없이 42번째 답글의 GET /api/v1/statuses/{id}/context 호출", async () => {
      const 위 = (await 대화읽기(request, 줄기.at(-1) ?? '')).위;
      await verify("위 대화가 가장 가까운 40건만 반환된다", 위.join(' '), 줄기.slice(1, 41).join(' '));
    });
    await test.step("토큰 없이 답글 61건이 달린 글의 GET /api/v1/statuses/{id}/context 호출", async () => {
      const 아래 = (await 대화읽기(request, 넓은글)).아래;
      await verify("아래 대화가 60건만 반환된다", 아래.length, 60);
    });
    await test.step("토큰 없이 글타래 첫 글의 GET /api/v1/statuses/{id}/context 호출", async () => {
      const 아래 = (await 대화읽기(request, 줄기[0] ?? '')).아래;
      await verify("아래 대화가 20단계까지만 반환된다", 아래.join(' '), 줄기.slice(1, 21).join(' '));
    });
    await test.step("로그인 토큰으로 같은 세 글의 GET /api/v1/statuses/{id}/context 호출", async () => {
      const 끝글 = await 대화읽기(request, 줄기.at(-1) ?? '', params.blockedPassword);
      const 넓은 = await 대화읽기(request, 넓은글, params.blockedPassword);
      const 첫글 = await 대화읽기(request, 줄기[0] ?? '', params.blockedPassword);
      await verify("위 41건 · 아래 61건 · 아래 41단계가 모두 반환된다", [끝글.위.length, 넓은.아래.length, 첫글.아래.length].join(' · '), '41 · 61 · 41');
    });
  } finally {
    await 글여럿지우기(request, params.blockedPassword, [...답글들, 넓은글, ...줄기]);
  }
});
