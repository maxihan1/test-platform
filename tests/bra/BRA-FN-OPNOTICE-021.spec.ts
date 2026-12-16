import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA공지본문, 공지만들기, 공지지우기, 본문읽기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPNOTICE-021',
  name: 'POST /opsapi/notices 로 "[QA]" 공지 하나 더 생성 시 새 공지 번호가 지운 번호보다 크게 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태', '"[QA]" 공지를 만들고 지운 상태'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
  }),
});

test(spec, async ({ admin, expected }) => {
  let 지운번호 = -1;
  let 새번호 = -1;
  try {
    await test.step('"[QA]" 공지 생성 후 삭제', async () => {
      const 응답 = await 공지만들기(admin, QA공지본문());
      지운번호 = Number((await 본문읽기(응답)).id ?? -1);
      const 삭제 = await 공지지우기(admin, 지운번호);
      await verify('만든 "[QA]" 공지가 삭제된다', 지운번호 > 0 && 삭제?.status() === 204, true, { blocker: true });
    });

    await test.step('POST /opsapi/notices 로 "[QA]" 공지 하나 더 생성', async () => {
      const 응답 = await 공지만들기(admin, QA공지본문());
      새번호 = Number((await 본문읽기(응답)).id ?? -1);
      await verify('공지 만들기 응답 코드가 200 으로 반환된다', 응답.status(), expected.응답코드);
      await verify('새 공지 번호가 지운 번호보다 크게 반환된다', 새번호 > 지운번호, true);
    });
  } finally {
    await 공지지우기(admin, 새번호);
  }
});
