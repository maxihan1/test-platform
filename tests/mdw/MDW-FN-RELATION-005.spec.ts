import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 글올리기, 글지우기, 내글지우기 } from './helpers/api.helper.js';
import { 다른계정새창 } from './helpers/account-window.helper.js';
import { 관계바꾸기 } from './helpers/profile-data.helper.js';
import { 실시간피드화면 } from './pages/live.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-RELATION-005',
  name: '신규 가입 계정을 차단한 두 번째 사용자가 있을 때 신규 가입 계정으로 [실시간 피드] 진입 시 qa_user2 글이 표시되지 않는다',
  precondition: ['신규 가입 계정을 차단한 두 번째 사용자'],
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
  const 머리 = 'MDW-FN-RELATION-005 차단당함 확인 글';
  let 둘째: Awaited<ReturnType<typeof 다른계정새창>> | undefined;
  let 글번호: string | undefined;
  let 사용자명 = '';

  try {
    await test.step('두 번째 사용자가 신규 가입 계정을 차단하고 글 게시', async () => {
      사용자명 = (await 신규계정로그인(page, params.adminId, params.adminPassword)).사용자명;
      둘째 = await 다른계정새창(page, params.user2Id, params.user2Password, true);
      await 관계바꾸기(둘째, 사용자명, 'block');
      await 내글지우기(둘째, 머리);
      글번호 = (await 글올리기(둘째, 머리)).id;
      await verify('두 번째 사용자 글이 게시된다', 글번호.length > 0, true, { blocker: true });
    });

    await test.step('신규 가입 계정으로 [실시간 피드] 진입', async () => {
      await 피드.열기();
      await verify('qa_user2 글이 표시되지 않는다', await 피드.글들.글(머리).상자.isVisible(), false);
    });
  } finally {
    if (둘째) {
      if (글번호) await 글지우기(둘째, 글번호);
      if (사용자명) await 관계바꾸기(둘째, 사용자명, 'unblock');
      await 둘째.context().close();
    }
  }
});
