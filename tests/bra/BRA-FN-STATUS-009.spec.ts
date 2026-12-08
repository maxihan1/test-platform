import { defineCase, test, verify } from '@platform/kit';

import { QA공지본문, 공지만들기, 공지지우기, 본문읽기, 서버기준시각 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-STATUS-009',
  name: '꺼진 공지가 있을 때 GET /api/serverstatus 호출 시 그 공지가 notices 에 반환되지 않는다',
  apiDoc: 2,
  precondition: ['꺼져 있는 "[QA]" 공지 1건'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

test(spec, async ({ request, admin }) => {
  let 공지번호 = -1;
  try {
    await test.step('꺼져 있는 "[QA]" 공지 1건 생성', async () => {
      const 값 = QA공지본문({ enabled: false, startsAt: await 서버기준시각(request, -60), endsAt: await 서버기준시각(request, 60) });
      공지번호 = Number((await 본문읽기(await 공지만들기(admin, 값))).id ?? -1);
      await verify('"[QA]" 공지가 생성된다', 공지번호 > 0, true, { blocker: true });
    });

    await test.step('GET /api/serverstatus 호출', async () => {
      const 응답 = await request.get('/api/serverstatus');
      const 번호들 = (((await 본문읽기(응답)).notices ?? []) as Record<string, unknown>[]).map((줄) => Number(줄.id));
      await verify('서버 상태 응답 코드가 200 으로 반환된다', 응답.status(), 200);
      await verify('그 공지가 notices 에 반환되지 않는다', 번호들.includes(공지번호), false);
    });
  } finally {
    await 공지지우기(admin, 공지번호);
  }
});
