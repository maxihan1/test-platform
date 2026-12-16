import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA공지본문, 공지만들기, 공지목록, 공지지우기, 본문읽기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPNOTICE-006',
  name: 'DELETE /opsapi/notices/{id} 호출 시 본문 없는 204 응답이 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태', '"[QA]" 공지 1건 생성 상태'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(204),
  }),
});

test(spec, async ({ admin, expected }) => {
  let 번호 = -1;
  try {
    await test.step('"[QA]" 공지 1건 생성', async () => {
      const 응답 = await 공지만들기(admin, QA공지본문());
      번호 = Number((await 본문읽기(응답)).id ?? -1);
      await verify('"[QA]" 공지 번호가 반환된다', 번호 > 0, true, { blocker: true });
    });

    await test.step('DELETE /opsapi/notices/{id} 호출', async () => {
      const 응답 = await admin.delete(`/opsapi/notices/${번호}`);
      const 글 = await 응답.text();
      const 코드 = await verify('공지 삭제 응답 코드가 204 로 반환된다', 응답.status(), expected.응답코드);
      const 빈본문 = await verify('삭제 응답 본문이 빈 글로 반환된다', 글, '');
      await verify('본문 없는 204 응답이 반환된다', 코드 && 빈본문, true);
    });

    await test.step('GET /opsapi/notices 로 삭제 뒤 목록 조회', async () => {
      const 번호들 = (await 공지목록(admin)).map((공지) => Number(공지.id));
      await verify('지운 공지가 목록에 반환되지 않는다', 번호들.includes(번호), false);
    });
  } finally {
    await 공지지우기(admin, 번호);
  }
});
