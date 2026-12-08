import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { type 일회용계정, 웹로그인, 일회용계정만들기, 주소경로 } from './helpers/web.helper.js';
import { 제재걸기, 제재모두풀기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-WEB-040',
  name: '정지된 일회용 계정으로 POST /Account/Login 호출 시 "/Account/Dashboard" 로 302 이동한다',
  apiDoc: 2,
  precondition: ['일회용 계정 정지 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ request, admin }) => {
  let 계정: 일회용계정 = { 가입상태: 0, 아이디: '', 비밀번호: '', 이메일: '', 계정번호: -1 };

  try {
    await test.step('일회용 계정 가입 후 정지 제재 걸기', async () => {
      계정 = await 일회용계정만들기(request, admin);
      const 제재 = await 제재걸기(admin, 계정.계정번호, { type: 'SUSPEND', reason: '[QA] 웹 로그인 정지 확인' });
      await verify('일회용 계정에 정지 제재가 걸린다', 제재.status(), 200, { blocker: true });
    });

    await test.step('POST /Account/Login 을 맞는 비밀번호로 호출', async () => {
      const 결과 = await 웹로그인(request, 계정.아이디, 계정.비밀번호);
      const 코드 = await verify('로그인 응답 코드가 302 로 반환된다', 결과.상태, 302);
      const 이동 = await verify('로그인 뒤 이동 주소가 /Account/Dashboard 로 반환된다', 주소경로(결과.위치), '/Account/Dashboard');
      await verify('"/Account/Dashboard" 로 302 이동한다', 코드 && 이동, true);
    });
  } finally {
    await 제재모두풀기(admin, 계정.계정번호);
  }
});
