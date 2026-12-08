import { defineCase, test, verify } from '@platform/kit';

import { QA공지본문, 공지만들기, 공지목록, 공지지우기, 본문읽기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPNOTICE-003',
  name: 'GET /opsapi/notices 호출 시 공지가 번호가 큰 것부터 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태', '"[QA]" 공지 2건 생성 상태'],
  params: null,
  expected: null,
});

test(spec, async ({ admin }) => {
  let 앞번호 = -1;
  let 뒤번호 = -1;
  try {
    await test.step('"[QA]" 공지 2건 생성', async () => {
      const 앞 = await 공지만들기(admin, QA공지본문());
      앞번호 = Number((await 본문읽기(앞)).id ?? -1);
      const 뒤 = await 공지만들기(admin, QA공지본문());
      뒤번호 = Number((await 본문읽기(뒤)).id ?? -1);
      await verify('"[QA]" 공지 2건의 번호가 반환된다', 앞번호 > 0 && 뒤번호 > 0, true, { blocker: true });
    });

    await test.step('GET /opsapi/notices 호출', async () => {
      const 번호들 = (await 공지목록(admin)).map((공지) => Number(공지.id));
      const 앞자리 = 번호들.indexOf(앞번호);
      const 뒤자리 = 번호들.indexOf(뒤번호);
      await verify('만든 "[QA]" 공지 2건이 목록에 반환된다', 앞자리 >= 0 && 뒤자리 >= 0, true);
      await verify('공지가 번호가 큰 것부터 반환된다', 뒤자리 >= 0 && 뒤자리 < 앞자리, true);
    });
  } finally {
    await 공지지우기(admin, 앞번호);
    await 공지지우기(admin, 뒤번호);
  }
});
