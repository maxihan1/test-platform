import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 마커조회, 마커저장, 시드글번호들 } from './helpers/status.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-TL-018',
  name: "home[last_read_id] 로 POST /api/v1/markers 저장 후 조회 시 home 의 last_read_id 가 저장한 번호로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 원래 = '';
  let 저장번호 = '';
  try {
    await test.step('저장할 공개 글 번호 조회', async () => {
      const 지금 = await 마커조회(request, params.user1Password);
      const 홈 = (지금.body.home ?? {}) as Record<string, unknown>;
      원래 = typeof 홈.last_read_id === 'string' ? 홈.last_read_id : '';
      저장번호 = (await 시드글번호들(request, 5)).find((n) => n !== 원래) ?? '';
      await verify('준비한 대상 번호가 조회된다', 저장번호 !== '' && 저장번호 !== 원래, true, { blocker: true });
    });
    await test.step('home[last_read_id] 로 POST /api/v1/markers 저장 후 조회', async () => {
      await verify('마커 저장 응답 코드가 200 으로 반환된다', await 마커저장(request, params.user1Password, 저장번호), 200, { blocker: true });
      const 조회 = await 마커조회(request, params.user1Password);
      const 홈 = (조회.body.home ?? {}) as Record<string, unknown>;
      await verify('home 의 last_read_id 가 저장한 번호로 반환된다', 홈.last_read_id, 저장번호);
    });
  } finally {
    await 마커저장(request, params.user1Password, 원래);
  }
});
