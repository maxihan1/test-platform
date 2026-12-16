import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';

export const spec = defineCase({
  tcId: 'BRO-FN-NOTICE-035',
  name: '게임 공개 주소 GET /api/serverstatus 요청 시 응답에 maintenance.active · message · startsAt · endsAt 와 serverTime 이 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

test(spec, async ({ page, request, params }) => {
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.step('GET /api/serverstatus 요청', async () => {
    const 응답 = await request.get('https://bossroom-api.maxihan.com/api/serverstatus');
    await verify('응답 코드가 200 으로 표시된다', 응답.status(), 200, { blocker: true });
    const 몸 = (await 응답.json()) as { maintenance?: Record<string, unknown>; serverTime?: unknown };
    const 점검 = 몸.maintenance ?? {};
    const 켜짐 = await verify('응답에 maintenance.active 가 참 · 거짓으로 표시된다', typeof 점검['active'], 'boolean');
    const 문구 = await verify('응답에 maintenance.message 가 표시된다', 'message' in 점검, true);
    const 시작 = await verify('응답에 maintenance.startsAt 이 표시된다', 'startsAt' in 점검, true);
    const 끝 = await verify('응답에 maintenance.endsAt 이 표시된다', 'endsAt' in 점검, true);
    const 시각 = await verify('응답에 serverTime 이 표시된다', typeof 몸.serverTime, 'string');
    await verify('응답에 maintenance.active · message · startsAt · endsAt 와 serverTime 이 표시된다', 켜짐 && 문구 && 시작 && 끝 && 시각, true);
  });
});
