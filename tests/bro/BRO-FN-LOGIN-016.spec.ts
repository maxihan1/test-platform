import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

export const spec = defineCase({
  tcId: 'BRO-FN-LOGIN-016',
  name: '쿠키 없이 GET /api/ops/summary 요청 시 응답이 401 · code "UNAUTHORIZED" · message "운영자 로그인이 필요합니다"로 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['로그인하지 않은 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ request }) => {
  await test.step('쿠키 없이 GET /api/ops/summary 요청', async () => {
    const 응답 = await request.get('/api/ops/summary');
    const 몸 = (await 응답.json()) as { code?: string; message?: string };
    const 상태 = await verify('응답 상태가 401 로 표시된다', 응답.status(), 401);
    const 코드 = await verify('응답 code 가 "UNAUTHORIZED"로 표시된다', 몸.code ?? '', 'UNAUTHORIZED');
    const 문구 = await verify('응답 message 가 "운영자 로그인이 필요합니다"로 표시된다', 몸.message ?? '', '운영자 로그인이 필요합니다');
    await verify('응답이 401 · code "UNAUTHORIZED" · message "운영자 로그인이 필요합니다"로 표시된다', 상태 && 코드 && 문구, true);
  });
});
