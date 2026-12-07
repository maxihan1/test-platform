import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글올리기 } from './helpers/api.helper.js';
import { 신규계정로그인 } from './helpers/account.helper.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';
import { 환경설정화면 } from './pages/preferences.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PREF-001',
  name: '내 글 [자세히] 메뉴 [삭제] 선택 시 확인 창 없이 그 글이 삭제된다',
  precondition: ['삭제 전 경고를 끈 신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 웹 = new 계정확인웹화면(page);
  const 설정 = new 환경설정화면(page);
  const 머리 = 'MDW-FN-PREF-001 지울 글';

  await test.step('신규 가입 계정으로 로그인', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await verify('신규 가입 계정으로 로그인된다', 웹.경로().startsWith('/auth/'), false, { blocker: true });
  });

  await test.step('삭제 전 경고 끄기', async () => {
    await 설정.열기('외관');
    await 설정.확인칸('게시물을 삭제하기 전 경고하기').uncheck();
    await 설정.저장하기();
    await verify('삭제 전 경고가 꺼진다', await 설정.켜짐(설정.확인칸('게시물을 삭제하기 전 경고하기')), false, { blocker: true });
  });

  await test.step('내 글 게시', async () => {
    const 글 = await 글올리기(page, 머리);
    await verify('내 글이 게시된다', 글.id.length > 0, true, { blocker: true });
  });

  await test.step('내 글 [자세히] 메뉴 [삭제] 선택', async () => {
    await 웹.홈글기다리며열기();
    const 글 = 웹.글들.글(머리);
    await 웹.글삭제누르기(글);
    const 창없음 = await verify('확인 창이 노출되지 않는다', await 웹.확인창.상자.isVisible(), false);
    const 삭제 = await verify('그 글이 삭제된다', await 웹.글사라질때까지(글), true);
    await verify('확인 창 없이 그 글이 삭제된다', 창없음 && 삭제, true);
  });
});
