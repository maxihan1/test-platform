import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 규칙추가화면 } from './pages/rule-new.page.js';
import { 서버규칙화면 } from './pages/rules.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-RULE-004',
  name: '서버 규칙 화면 진입 시 첫 줄에 [위로 이동]이 없고 마지막 줄에 [아래로 이동]이 없으며 줄마다 [삭제] 가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 서버 규칙 2건'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    만든수: z.number().describe('케이스가 만든 서버 규칙 수').default(2),
  }),
});

test(spec, async ({ page, params, expected }) => {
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

    await test.step('서버 규칙 화면 진입', async () => {
      await 목록.열기();
      await verify('케이스가 만든 서버 규칙 2건이 표시된다', (await 목록.규칙링크(첫규칙).count()) + (await 목록.규칙링크(둘째규칙).count()), expected.만든수, { blocker: true });
      const 위없음 = await verify('첫 줄에 [위로 이동]이 노출되지 않는다', (await 목록.첫줄글()).includes('위로 이동'), false);
      const 아래없음 = await verify('마지막 줄에 [아래로 이동]이 노출되지 않는다', (await 목록.마지막줄글()).includes('아래로 이동'), false);
      const 삭제 = await verify('줄마다 [삭제] 가 노출된다', (await 목록.삭제들.count()) === (await 목록.규칙제목들.count()), true);
      await verify('첫 줄에 [위로 이동]이 없고 마지막 줄에 [아래로 이동]이 없으며 줄마다 [삭제] 가 노출된다', 위없음 && 아래없음 && 삭제, true);
    });
  } finally {
    await 목록.규칙지우기(첫규칙);
    await 목록.규칙지우기(둘째규칙);
  }
});
