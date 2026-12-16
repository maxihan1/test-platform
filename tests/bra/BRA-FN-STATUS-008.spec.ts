import { defineCase, test, verify } from '@platform/kit';

import { QA공지본문, 공지만들기, 공지목록, 공지지우기, 본문읽기, 서버기준시각 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-STATUS-008',
  name: '기간이 끝난 공지가 있을 때 GET /api/serverstatus 호출 시 그 공지가 notices 에 반환되지 않는다',
  apiDoc: 2,
  precondition: ['켜져 있고 기간이 끝난 "[QA]" 공지 1건'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

test(spec, async ({ request, admin }) => {
  let 공지번호 = -1;
  try {
    await test.step('켜져 있고 기간이 끝난 "[QA]" 공지 1건 생성', async () => {
      const 값 = QA공지본문({ enabled: true, startsAt: await 서버기준시각(request, -120), endsAt: await 서버기준시각(request, -60) });
      공지번호 = Number((await 본문읽기(await 공지만들기(admin, 값))).id ?? -1);
      await verify('"[QA]" 공지가 생성된다', 공지번호 > 0, true, { blocker: true });
      const 저장 = (await 공지목록(admin)).find((공지) => Number(공지.id) === 공지번호);
      await verify('"[QA]" 공지가 켜진 채 저장된다', 저장?.enabled, true, { blocker: true });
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
