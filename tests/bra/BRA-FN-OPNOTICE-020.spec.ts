import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 본문읽기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPNOTICE-020',
  name: 'POST /opsapi/notices 를 깨진 JSON 본문으로 호출 시 application/problem+json 형식의 400 응답이 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(400),
    본문형식: z.string().describe('응답 본문 형식').default('application/problem+json'),
  }),
});

test(spec, async ({ admin, expected }) => {
  await test.step('POST /opsapi/notices 를 깨진 JSON 본문으로 호출', async () => {
    const 응답 = await admin.post('/opsapi/notices', { headers: { 'content-type': 'application/json' }, data: '{' });
    const 형식 = (응답.headers()['content-type'] ?? '').split(';')[0]?.trim() ?? '';
    const 코드 = await verify('공지 만들기 응답 코드가 400 으로 반환된다', 응답.status(), expected.응답코드);
    const 본문형식 = await verify('content-type 이 application/problem+json 으로 반환된다', 형식, expected.본문형식);
    const 값 = await 본문읽기(응답);
    const 코드칸없음 = await verify('본문에 code 칸이 없다', 값.code === undefined, true);
    await verify('application/problem+json 형식의 400 응답이 반환된다', 코드 && 본문형식 && 코드칸없음, true);
  });
});
