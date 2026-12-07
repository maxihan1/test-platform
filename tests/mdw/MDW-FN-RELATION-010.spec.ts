import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글올리기, 글지우기, 내글지우기, API } from './helpers/api.helper.js';
import { 관리자계정조치 } from './helpers/account-admin.helper.js';
import { 역할로그인 } from './helpers/account-window.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-RELATION-010',
  name: '관리자가 제한한 두 번째 사용자가 공개 범위 [공개]로 글 게시 시 게시된 글 공개 범위가 조용한 공개로 표시된다',
  precondition: ['관리자가 제한한 두 번째 사용자 로그인 상태'],
  params: z.object({
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 프로필동작화면(page);
  const 머리 = 'MDW-FN-RELATION-010 제한 계정 글';
  let 제한함 = false;
  let 글번호: string | undefined;

  try {
    await test.step('관리자가 두 번째 사용자 제한', async () => {
      await 관리자계정조치(page, params.adminId, params.adminPassword, 'qa_user2', 'silence');
      제한함 = true;
    });

    await test.step('두 번째 사용자 로그인 후 제한 확인', async () => {
    await 역할로그인(page, params.user2Id, params.user2Password);
      const 나 = (await API(page, 'GET', '/api/v1/accounts/verify_credentials')) as { limited?: boolean };
      await verify('두 번째 사용자 계정이 제한 상태다', 나.limited === true, true, { blocker: true });
    });

    await test.step('공개 범위 [공개]로 글 게시', async () => {
      await 내글지우기(page, 머리);
      글번호 = (await 글올리기(page, 머리, { 공개범위: 'public' })).id;
      await 화면.내프로필열기('qa_user2');
      await 화면.글그려질때까지();
      await 화면.글들.글(머리).끌어오기();
      await verify('게시된 글 공개 범위가 조용한 공개로 표시된다', await 나타났나(화면.글공개범위(머리, '조용한 공개')), true);
    });
  } finally {
    if (글번호) await 글지우기(page, 글번호);
    if (제한함) await 관리자계정조치(page, params.adminId, params.adminPassword, 'qa_user2', 'unsilence');
  }
});
