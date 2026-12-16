import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 게임로그인, 제재걸기, 제재모두풀기 } from './helpers/api.helper.js';
import { 일회용계정만들기, type 일회용계정 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-AUTH-019',
  name: '정지된 일회용 계정으로 POST /api/login 호출 시 403 응답에 "Set-Cookie" 헤더가 반환된다',
  apiDoc: 2,
  precondition: ['일회용 계정 정지 상태'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(403),
  }),
});

test(spec, async ({ request, admin, expected }) => {
  let 계정: 일회용계정 | undefined;
  try {
    await test.step('일회용 계정 가입 후 정지 제재 걸기', async () => {
      계정 = await 일회용계정만들기(request, admin);
      const 제재 = await 제재걸기(admin, 계정.계정번호, { type: 'SUSPEND', reason: '[QA] 로그인 정지 확인' });
      await verify('일회용 계정에 정지 제재가 걸린다', 제재.status(), 200, { blocker: true });
    });

    await test.step('POST /api/login 을 맞는 비밀번호로 호출', async () => {
      const 응답 = await 게임로그인(request, 계정?.아이디 ?? '', 계정?.비밀번호 ?? '');
      const 코드 = await verify('로그인 응답 코드가 403 으로 반환된다', 응답.status(), expected.응답코드);
      const 쿠키 = await verify('로그인 응답에 "Set-Cookie" 헤더가 반환된다', (응답.headers()['set-cookie'] ?? '') !== '', true);
      await verify('403 응답에 "Set-Cookie" 헤더가 반환된다', 코드 && 쿠키, true);
    });
  } finally {
    if (계정 !== undefined) await 제재모두풀기(admin, 계정.계정번호);
  }
});
