import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA공지본문, 공지만들기, 공지지우기, 목록조회, 본문읽기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-AUTH-002',
  name: 'GET /opsapi/logs/audit?area=NOTICE 호출 시 그 공지 작업 기록의 operator 가 "qa-admin-key" 로 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태', '고정 운영 키로 "[QA]" 공지 1건 생성 상태'],
  params: null,
  expected: z.object({
    운영자: z.string().describe('작업 기록의 운영자 이름').default('qa-admin-key'),
  }),
});

test(spec, async ({ admin, expected }) => {
  let 공지번호 = -1;
  let 제목 = '';
  try {
    await test.step('고정 운영 키로 "[QA]" 공지 1건 생성', async () => {
      const 값 = QA공지본문();
      제목 = String(값.title);
      공지번호 = Number((await 본문읽기(await 공지만들기(admin, 값))).id ?? -1);
      await verify('"[QA]" 공지가 생성된다', 공지번호 > 0, true, { blocker: true });
    });

    await test.step('GET /opsapi/logs/audit?area=NOTICE 호출', async () => {
      const { 상태, 값 } = await 목록조회(admin, '/opsapi/logs/audit?area=NOTICE&size=50');
      const 번호꼴 = new RegExp(`(^|\\D)${공지번호}(\\D|$)`);
      const 기록 = ((값.items ?? []) as Record<string, unknown>[]).find(
        (줄) => `${String(줄.target)} ${String(줄.detail)}`.includes(제목) || 번호꼴.test(String(줄.target)),
      );
      await verify('작업 기록 응답 코드가 200 으로 반환된다', 상태, 200);
      await verify('작업 기록에 그 공지 기록이 반환된다', 기록 !== undefined, true);
      await verify('그 공지 작업 기록의 operator 가 "qa-admin-key" 로 반환된다', 기록?.operator, expected.운영자);
    });
  } finally {
    await 공지지우기(admin, 공지번호);
  }
});
