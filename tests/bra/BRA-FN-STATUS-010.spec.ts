import { defineCase, test, verify } from '@platform/kit';

import { QA공지본문, 공지만들기, 공지지우기, 본문읽기, 서버기준시각 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-STATUS-010',
  name: 'GET /api/serverstatus 호출 시 시작이 늦은 공지가 notices 에 먼저 반환된다',
  apiDoc: 2,
  precondition: ['시작 시각이 다른 켜진 "[QA]" 공지 2건'],
  params: null,
  expected: null,
});

test(spec, async ({ request, admin }) => {
  let 이른공지 = -1;
  let 늦은공지 = -1;
  try {
    await test.step('시작 시각이 다른 켜진 "[QA]" 공지 2건 생성', async () => {
      const 끝 = await 서버기준시각(request, 60);
      이른공지 = Number((await 본문읽기(await 공지만들기(admin, QA공지본문({ enabled: true, startsAt: await 서버기준시각(request, -120), endsAt: 끝 })))).id ?? -1);
      늦은공지 = Number((await 본문읽기(await 공지만들기(admin, QA공지본문({ enabled: true, startsAt: await 서버기준시각(request, -60), endsAt: 끝 })))).id ?? -1);
      await verify('시작이 이른 "[QA]" 공지가 생성된다', 이른공지 > 0, true, { blocker: true });
      await verify('시작이 늦은 "[QA]" 공지가 생성된다', 늦은공지 > 0, true, { blocker: true });
    });

    await test.step('GET /api/serverstatus 호출', async () => {
      const 번호들 = (((await 본문읽기(await request.get('/api/serverstatus'))).notices ?? []) as Record<string, unknown>[]).map((줄) => Number(줄.id));
      const 이른자리 = 번호들.indexOf(이른공지);
      const 늦은자리 = 번호들.indexOf(늦은공지);
      const 이른것 = await verify('시작이 이른 공지가 notices 에 반환된다', 이른자리 >= 0, true);
      const 늦은것 = await verify('시작이 늦은 공지가 notices 에 반환된다', 늦은자리 >= 0, true);
      await verify('시작이 늦은 공지가 notices 에 먼저 반환된다', 이른것 && 늦은것 && 늦은자리 < 이른자리, true);
    });
  } finally {
    await 공지지우기(admin, 이른공지);
    await 공지지우기(admin, 늦은공지);
  }
});
