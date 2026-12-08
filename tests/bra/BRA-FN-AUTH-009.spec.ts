import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자토큰받기, 토큰본문 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-AUTH-009',
  name: 'POST /opsapi/login 으로 받은 토큰 본문 해석 시 토큰의 operatorId · operatorName 이 응답의 운영자 id · userName 과 같은 값으로 반환된다',
  apiDoc: 2,
  precondition: ['운영자 계정'],
  params: z.object({
    opsId: z.string().describe('운영자 아이디').optional().meta({ secret: true, account: '운영자' }),
    opsPassword: z.string().describe('운영자 비밀번호').optional().meta({ secret: true, account: '운영자' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 토큰 = '';
  let 운영자번호 = -1;
  let 운영자아이디 = '';

  await test.step('운영자 계정으로 POST /opsapi/login 호출', async () => {
    const 결과 = await 운영자토큰받기(request, params.opsId ?? '', params.opsPassword ?? '');
    토큰 = 결과.토큰;
    운영자번호 = 결과.운영자번호;
    운영자아이디 = 결과.운영자아이디;
    await verify('운영자 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
    await verify('응답의 운영자 id · userName 이 비지 않은 값으로 반환된다', 운영자번호 > 0 && 운영자아이디 !== '', true, { blocker: true });
  });

  await test.step('POST /opsapi/login 으로 받은 토큰 본문 해석', async () => {
    const 본문 = 토큰본문(토큰);
    const 번호 = await verify('토큰의 operatorId 가 응답의 운영자 id 와 같은 값으로 반환된다', Number(본문.operatorId), 운영자번호);
    const 이름 = await verify('토큰의 operatorName 이 응답의 운영자 userName 과 같은 값으로 반환된다', String(본문.operatorName), 운영자아이디);
    await verify('토큰의 operatorId · operatorName 이 응답의 운영자 id · userName 과 같은 값으로 반환된다', 번호 && 이름, true);
  });
});
