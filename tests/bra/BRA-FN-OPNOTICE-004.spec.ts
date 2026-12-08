import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA공지본문, 공지만들기, 공지목록, 공지지우기, 본문읽기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPNOTICE-004',
  name: 'POST /opsapi/notices 로 "[QA]" 공지 생성 시 공지 한 건이 든 200 응답이 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
  }),
});

test(spec, async ({ admin, expected }) => {
  let 번호 = -1;
  try {
    await test.step('POST /opsapi/notices 로 "[QA]" 공지 생성', async () => {
      const 본문 = QA공지본문();
      const 응답 = await 공지만들기(admin, 본문);
      const 값 = await 본문읽기(응답);
      번호 = Number(값.id ?? -1);
      const 코드 = await verify('공지 만들기 응답 코드가 200 으로 반환된다', 응답.status(), expected.응답코드);
      const 있음 = await verify('응답에 공지 번호가 반환된다', 번호 > 0, true);
      const 제목 = await verify('응답 title 이 보낸 제목으로 반환된다', 값.title, 본문.title);
      await verify('공지 한 건이 든 200 응답이 반환된다', 코드 && 있음 && 제목, true);
    });

    await test.step('GET /opsapi/notices 로 공지 목록 조회', async () => {
      const 번호들 = (await 공지목록(admin)).map((공지) => Number(공지.id));
      await verify('만든 공지가 목록에 반환된다', 번호들.includes(번호), true);
    });

    await test.step('DELETE /opsapi/notices/{id} 로 공지 삭제', async () => {
      const 응답 = await 공지지우기(admin, 번호);
      await verify('공지 삭제 응답 코드가 204 로 반환된다', 응답?.status(), 204);
    });

    await test.step('GET /opsapi/notices 로 삭제 뒤 목록 조회', async () => {
      const 번호들 = (await 공지목록(admin)).map((공지) => Number(공지.id));
      await verify('지운 공지가 목록에 반환되지 않는다', 번호들.includes(번호), false);
      번호 = -1;
    });
  } finally {
    await 공지지우기(admin, 번호);
  }
});
