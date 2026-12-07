import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 규칙추가화면 } from './pages/rule-new.page.js';
import { 서버규칙화면 } from './pages/rules.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-RULE-008',
  name: '둘째 규칙 [위로 이동] 선택 시 둘째 규칙이 첫 줄로 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 서버 규칙 2건'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 추가 = new 규칙추가화면(page);
  const 목록 = new 서버규칙화면(page);
  const 첫규칙 = `자동 테스트 규칙 ${고유이름('a')}`;
  const 둘째규칙 = `자동 테스트 규칙 ${고유이름('b')}`;

  try {
    await test.step('서버 규칙 2건 만들기', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 추가.규칙만들기(첫규칙);
      await 추가.규칙만들기(둘째규칙);
    });

    let 첫자리 = -1;
    await test.step('서버 규칙 화면 진입', async () => {
      await 목록.열기();
      const 차례 = await 목록.규칙글차례();
      첫자리 = 차례.indexOf(첫규칙);
      await verify('둘째 규칙이 첫 규칙 아래에 표시된다', 차례.indexOf(둘째규칙) > 첫자리 && 첫자리 >= 0, true, { blocker: true });
    });

    await test.step('둘째 규칙 [위로 이동] 선택', async () => {
      await 목록.위로이동(둘째규칙);
      await verify('둘째 규칙이 첫 줄로 표시된다', (await 목록.규칙글차례()).indexOf(둘째규칙), 첫자리);
    });
  } finally {
    await 목록.규칙지우기(첫규칙);
    await 목록.규칙지우기(둘째규칙);
  }
});
