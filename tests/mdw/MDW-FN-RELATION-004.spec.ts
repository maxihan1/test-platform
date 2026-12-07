import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 글올리기, 글지우기, 내글지우기 } from './helpers/api.helper.js';
import { 다른계정새창 } from './helpers/account-window.helper.js';
import { 관계바꾸기 } from './helpers/profile-data.helper.js';
import { 실시간피드화면 } from './pages/live.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-RELATION-004',
  name: '두 번째 사용자를 차단한 상태에서 두 번째 사용자 글이 있는 [실시간 피드] 진입 시 qa_user2 글이 표시되지 않는다',
  precondition: ['두 번째 사용자를 차단한 신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 피드 = new 실시간피드화면(page);
  const 머리 = 'MDW-FN-RELATION-004 차단 확인 글';
  let 둘째: Awaited<ReturnType<typeof 다른계정새창>> | undefined;
  let 글번호: string | undefined;

  try {
    await test.step('두 번째 사용자 글 게시 후 신규 가입 계정이 차단', async () => {
      둘째 = await 다른계정새창(page, params.user2Id, params.user2Password, true);
      await 내글지우기(둘째, 머리);
      글번호 = (await 글올리기(둘째, 머리)).id;
    await 신규계정로그인(page, params.adminId, params.adminPassword);
      await 관계바꾸기(page, 'qa_user2', 'block');
      await verify('두 번째 사용자 글이 게시된다', 글번호.length > 0, true, { blocker: true });
    });

    await test.step('두 번째 사용자 글이 있는 [실시간 피드] 진입', async () => {
      await 피드.열기();
      await verify('qa_user2 글이 표시되지 않는다', await 피드.글들.글(머리).상자.isVisible(), false);
    });
  } finally {
    if (둘째) {
      if (글번호) await 글지우기(둘째, 글번호);
      await 둘째.context().close();
    }
  }
});
