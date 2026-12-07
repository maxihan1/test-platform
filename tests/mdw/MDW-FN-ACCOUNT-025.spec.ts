import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';
import { 내앱화면 } from './pages/applications.page.js';
import { 승인된앱화면 } from './pages/authorized-apps.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-ACCOUNT-025',
  name: '승인된 애플리케이션 앱 [삭제]와 확인 창 버튼 선택 시 "애플리케이션이 삭제되었습니다." 문구가 노출된다',
  precondition: ['승인한 애플리케이션이 있는 신규 가입 계정 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 웹 = new 계정확인웹화면(page);
  const 목록 = new 승인된앱화면(page);
  const 앱이름 = 'MDW-FN-ACCOUNT-025 앱';

  await test.step('신규 가입 계정으로 로그인', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await verify('신규 가입 계정으로 로그인된다', 웹.경로().startsWith('/auth/'), false, { blocker: true });
  });

  await test.step('애플리케이션 만들기', async () => {
    await new 내앱화면(page).만들고상세열기(앱이름);
    await 목록.열기();
    await verify('승인한 애플리케이션이 목록에 표시된다', await 목록.앱이름(앱이름).isVisible(), true, { blocker: true });
  });

  await test.step('앱 [삭제]와 확인 창 버튼 선택', async () => {
    await 목록.하나뿐인앱삭제();
    await verify('"애플리케이션이 삭제되었습니다." 문구가 노출된다', await 목록.알림('애플리케이션이 삭제되었습니다.').isVisible(), true);
  });
});
