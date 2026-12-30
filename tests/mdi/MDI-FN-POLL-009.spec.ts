import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정글목록, 투표하기 } from './helpers/status.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-POLL-009',
  name: "종료된 설문에 POST /api/v1/polls/{id}/votes 호출 시 응답 코드가 422 이고 error 에 \"이미 종료된 설문\" 이 반환된다",
  apiDoc: 1,
  precondition: ["홈이 빈 계정 토큰 보유", "minjun_dev 의 종료된 설문 존재"],
  params: z.object({
    emptyPassword: z.string().describe('홈이 빈 계정 토큰').optional().meta({ secret: true, account: '홈이 빈 계정' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  let 설문 = '';
  await test.step('minjun_dev 의 종료된 설문 조회', async () => {
    const 설문들 = (await 계정글목록(request, params.emptyPassword, 'minjun_dev')).map((글) => 글.poll as { id?: string; expired?: boolean } | null);
    설문 = 설문들.find((하나) => 하나?.expired === true)?.id ?? '';
    await verify('expired 가 true 인 설문이 조회된다', 설문 !== '', true, { blocker: true });
  });
  await test.step("종료된 설문에 POST /api/v1/polls/{id}/votes 호출", async () => {
    const 투표 = await 투표하기(request, params.emptyPassword, 설문, [0]);
    const 코드 = await verify('응답 코드가 422 로 반환된다', 투표.status, 422);
    const 오류 = await verify('error 에 "이미 종료된 설문" 이 반환된다', String(투표.body.error).includes('이미 종료된 설문'), true);
    await verify("응답 코드가 422 이고 error 에 \"이미 종료된 설문\" 이 반환된다", 코드 && 오류, true);
  });
});
