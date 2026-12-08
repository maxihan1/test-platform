import { defineCase, test, verify } from '@platform/kit';

import { 본문읽기, 점검되돌리기, 점검설정쓰기, 점검설정읽기, 점검허용번호들 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-STATUS-006',
  name: 'GET /api/serverstatus 호출 시 maintenance.startsAt · endsAt 이 null 로 반환된다',
  apiDoc: 2,
  precondition: ['점검 꺼짐 상태', '점검 시작 · 끝 시각 없음'],
  params: null,
  expected: null,
});

test(spec, async ({ request, admin }) => {
  const 앞설정 = await 점검설정읽기(admin);
  try {
    await test.step('시작 · 끝 시각 없이 점검 끄기', async () => {
      const 응답 = await 점검설정쓰기(admin, {
        enabled: false,
        message: '',
        startsAt: null,
        endsAt: null,
        allowedAccountIds: await 점검허용번호들(admin, 앞설정),
      });
      await verify('점검 설정이 저장된다', 응답.status(), 200, { blocker: true });
    });

    await test.step('GET /api/serverstatus 호출', async () => {
      const 값 = await 본문읽기(await request.get('/api/serverstatus'));
      const 점검 = (값.maintenance ?? {}) as Record<string, unknown>;
      const 시작 = await verify('maintenance.startsAt 이 null 로 반환된다', 점검.startsAt, null);
      const 끝 = await verify('maintenance.endsAt 이 null 로 반환된다', 점검.endsAt, null);
      await verify('maintenance.startsAt · endsAt 이 null 로 반환된다', 시작 && 끝, true);
    });
  } finally {
    await 점검되돌리기(admin, 앞설정);
  }
});
