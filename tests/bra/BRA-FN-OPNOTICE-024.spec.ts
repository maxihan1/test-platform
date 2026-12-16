import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA공지본문, 공지만들기, 공지지우기, 본문읽기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPNOTICE-024',
  name: 'PUT /opsapi/notices/{id} 를 빈 제목으로 호출 시 응답 코드가 400 으로 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태', '"[QA]" 공지 1건 생성 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(400),
  }),
});

test(spec, async ({ admin, expected }) => {
  let 번호 = -1;
  const 본문 = QA공지본문();
  try {
    await test.step('"[QA]" 공지 1건 생성', async () => {
      const 응답 = await 공지만들기(admin, 본문);
      번호 = Number((await 본문읽기(응답)).id ?? -1);
      await verify('"[QA]" 공지 번호가 반환된다', 번호 > 0, true, { blocker: true });
    });

    await test.step('PUT /opsapi/notices/{id} 를 빈 제목으로 호출', async () => {
      const 응답 = await admin.put(`/opsapi/notices/${번호}`, { data: { ...본문, title: '' } });
      await verify('응답 코드가 400 으로 반환된다', 응답.status(), expected.응답코드);
    });
  } finally {
    await 공지지우기(admin, 번호);
  }
});
