import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글올리기 } from './helpers/api.helper.js';
import { 신규계정로그인 } from './helpers/account.helper.js';
import { 다른계정새창 } from './helpers/account-window.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-VISIBLE-008',
  name: '[누가 인용할 수 있는지]에서 [나에게만] 저장 시 두 번째 사용자로 연 그 글 부스트 메뉴에 "인용을 비허용한 게시물"이 표시된다',
  precondition: ['내 공개 글이 있는 신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 작성화면(page);
  const 글화면 = new 글보기화면(page);
  const 머리 = 'MDW-FN-VISIBLE-008 글';
  let 글주소 = '';

  await test.step('신규 가입 계정으로 로그인 후 내 글 게시', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    const 글 = await 글올리기(page, 머리, { 공개범위: 'public' });
    글주소 = 글.url;
    await 글화면.열기(글.url);
    await verify('내 공개 글이 있는 신규 가입 계정 로그인 상태', await 글화면.문구(머리).isVisible(), true, { blocker: true });
  });

  await test.step('[누가 인용할 수 있는지]에서 [나에게만] 저장', async () => {
    await 글화면.메뉴열기();
    await 글화면.메뉴항목선택('누가 인용할 수 있는지');
    await 화면.인용정책열기();
    await 화면.공개범위선택지('나에게만').click();
    await 화면.공개범위저장();
    const 창 = await 다른계정새창(page, params.user2Id, params.user2Password);
    try {
      const 남화면 = new 글보기화면(창);
      await 남화면.열기(글주소);
      await 남화면.부스트메뉴열기();
      const 표시 = await 남화면.메뉴문구('인용을 비허용한 게시물').waitFor({ timeout: 10_000 }).then(() => true, () => false);
      await verify('두 번째 사용자로 연 그 글 부스트 메뉴에 "인용을 비허용한 게시물"이 표시된다', 표시, true);
    } finally {
      await 창.context().close();
    }
  });
});
