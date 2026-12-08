import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 목록조회, 본문읽기, 제재걸기, 제재모두풀기, 제재풀기 } from './helpers/api.helper.js';
import { 일회용계정만들기, type 일회용계정 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPUSER-017',
  name: 'POST /opsapi/sanctions/{id}/release 로 제재 풀기 시 releasedAt · releasedBy · releaseReason 이 채워진 제재가 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태', '일회용 계정 정지 상태'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
  }),
});

test(spec, async ({ request, admin, expected }) => {
  let 계정: 일회용계정 | undefined;
  let 제재번호 = -1;
  try {
    await test.step('일회용 계정 가입 후 정지 제재 걸기', async () => {
      계정 = await 일회용계정만들기(request, admin);
      const 제재 = await 제재걸기(admin, 계정.계정번호, { type: 'SUSPEND', reason: '[QA] 해제 확인용 정지' });
      제재번호 = Number((await 본문읽기(제재)).id ?? -1);
      await verify('일회용 계정에 정지 제재가 걸린다', 제재.status(), 200, { blocker: true });
    });

    await test.step('POST /opsapi/sanctions/{id}/release 로 제재 풀기', async () => {
      const 응답 = await 제재풀기(admin, 제재번호, '[QA] 해제 확인');
      const 값 = await 본문읽기(응답);
      const 코드 = await verify('해제 응답 코드가 200 으로 반환된다', 응답.status(), expected.응답코드);
      const 시각 = await verify('releasedAt 이 빈 값이 아닌 시각으로 반환된다', String(값.releasedAt ?? '') !== '', true);
      const 누가 = await verify('releasedBy 가 빈 값이 아닌 글로 반환된다', String(값.releasedBy ?? '') !== '', true);
      const 사유 = await verify('releaseReason 이 빈 값이 아닌 글로 반환된다', String(값.releaseReason ?? '') !== '', true);
      await verify('releasedAt · releasedBy · releaseReason 이 채워진 제재가 반환된다', 코드 && 시각 && 누가 && 사유, true);
    });

    await test.step('GET /opsapi/users/{id} 로 일회용 계정 조회', async () => {
      const { 값 } = await 목록조회(admin, `/opsapi/users/${계정?.계정번호 ?? -1}`);
      await verify('일회용 계정의 suspended 가 false 로 반환된다', 값.suspended, false);
    });
  } finally {
    if (계정 !== undefined) await 제재모두풀기(admin, 계정.계정번호);
  }
});
