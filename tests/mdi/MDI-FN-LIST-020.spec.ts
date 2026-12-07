import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 리스트만들기, 리스트지우기, 인증머리, 줄목록 } from './helpers/api.helper.js';
import { 응답읽기 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-LIST-020',
  name: '리스트 50개 상태에서 51번째 리스트 만들기 시 응답 코드가 422 이고 error 에 "리스트 최대 개수를 초과합니다" 가 반환된다',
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
  const 리스트수 = async (): Promise<number> => 줄목록((await 응답읽기(await request.get('/api/v1/lists', { headers: 인증머리(params.emptyPassword) }))).body).length;
  try {
    await test.step("리스트 50개 채우기", async () => {
      const 있던수 = await 리스트수();
      let 남은수 = 50 - 있던수;
      while (남은수 > 0) {
        const 한묶음 = Math.min(10, 남은수);
        const 만든들 = await Promise.all(Array.from({ length: 한묶음 }, () => 리스트만들기(request, params.emptyPassword, { title: 고유이름('list-fill') })));
        만든번호.push(...만든들.map((m) => m.id).filter((id) => id !== ''));
        남은수 -= 한묶음;
      }
      await verify('리스트가 50개 등록된다', await 리스트수(), 50, { blocker: true });
    });
    await test.step("리스트 50개 상태에서 51번째 리스트 만들기", async () => {
      const 만든 = await 리스트만들기(request, params.emptyPassword, { title: 고유이름('list-over') });
      if (만든.id !== '') 만든번호.push(만든.id);
      const 코드 = await verify('상태 코드가 422 로 반환된다', 만든.status, 422);
      const 오류 = await verify('error 에 "리스트 최대 개수를 초과합니다" 가 포함된다', String(만든.body.error ?? '').includes('리스트 최대 개수를 초과합니다'), true);
      await verify('응답 코드가 422 이고 error 에 "리스트 최대 개수를 초과합니다" 가 반환된다', 코드 && 오류, true);
    });
  } finally {
    await Promise.all(만든번호.map((번호) => 리스트지우기(request, params.emptyPassword, 번호)));
  }
});
