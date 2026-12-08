import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA공지본문, 공지만들기, 공지목록, 공지지우기, 꼬리표, 본문읽기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPNOTICE-005',
  name: 'PUT /opsapi/notices/{id} 로 제목 변경 시 변경한 제목의 공지가 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태', '"[QA]" 공지 1건 생성 상태'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
  }),
});

test(spec, async ({ admin, expected }) => {
  let 번호 = -1;
  const 본문 = QA공지본문();
  const 새제목 = `[QA] 변경 ${꼬리표()}`;
  try {
    await test.step('"[QA]" 공지 1건 생성', async () => {
      const 응답 = await 공지만들기(admin, 본문);
      번호 = Number((await 본문읽기(응답)).id ?? -1);
      await verify('"[QA]" 공지 번호가 반환된다', 번호 > 0, true, { blocker: true });
    });

    await test.step('PUT /opsapi/notices/{id} 로 제목 변경', async () => {
      const 응답 = await admin.put(`/opsapi/notices/${번호}`, { data: { ...본문, title: 새제목 } });
      const 값 = await 본문읽기(응답);
      const 코드 = await verify('공지 변경 응답 코드가 200 으로 반환된다', 응답.status(), expected.응답코드);
      const 제목 = await verify('응답 title 이 변경한 제목으로 반환된다', 값.title, 새제목);
      await verify('변경한 제목의 공지가 반환된다', 코드 && 제목, true);
    });

    await test.step('GET /opsapi/notices 로 변경 뒤 목록 조회', async () => {
      const 공지 = (await 공지목록(admin)).find((줄) => Number(줄.id) === 번호);
      await verify('목록의 공지 title 이 변경한 제목으로 반환된다', 공지?.title, 새제목);
    });
  } finally {
    await 공지지우기(admin, 번호);
  }
});
