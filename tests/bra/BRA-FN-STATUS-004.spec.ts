import { defineCase, test, verify } from '@platform/kit';

import { 본문읽기, 서버기준시각, 점검되돌리기, 점검설정쓰기, 점검설정읽기, 점검허용번호들 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-STATUS-004',
  name: '시작 전 점검 켜짐 상태에서 GET /api/serverstatus 호출 시 maintenance.active 가 false 로 반환된다',
  apiDoc: 2,
  precondition: ['점검 켜짐 상태', '점검 시작 시각이 지금보다 뒤'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

test(spec, async ({ request, admin }) => {
  const 앞설정 = await 점검설정읽기(admin);
  try {
    await test.step('시작이 하루 뒤인 점검 켜기', async () => {
      const 응답 = await 점검설정쓰기(admin, {
        enabled: true,
        message: '[QA] 점검',
        startsAt: await 서버기준시각(request, 1440),
        endsAt: await 서버기준시각(request, 1500),
        allowedAccountIds: await 점검허용번호들(admin, 앞설정),
      });
      await verify('점검 설정이 저장된다', 응답.status(), 200, { blocker: true });
      await verify('점검이 켜진 채 저장된다', (await 점검설정읽기(admin)).enabled, true, { blocker: true });
    });

    await test.step('GET /api/serverstatus 호출', async () => {
      const 값 = await 본문읽기(await request.get('/api/serverstatus'));
      const 점검 = (값.maintenance ?? {}) as Record<string, unknown>;
      await verify('maintenance.active 가 false 로 반환된다', 점검.active, false);
    });
  } finally {
    await 점검되돌리기(admin, 앞설정);
  }
});
