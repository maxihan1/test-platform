import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';
import { 내앱화면 } from './pages/applications.page.js';
import { 승인된앱화면 } from './pages/authorized-apps.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-ACCOUNT-024',
  name: '/oauth/authorized_applications 진입 시 안내 "API를 통해 이 계정에 접근 가능한 애플리케이션의 목록입니다"와 앱 이름 · [삭제]가 노출된다',
  precondition: ['승인한 애플리케이션이 있는 신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 웹 = new 계정확인웹화면(page);
  const 목록 = new 승인된앱화면(page);
  const 앱이름 = 'MDW-FN-ACCOUNT-024 앱';

  await test.step('신규 가입 계정으로 로그인', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await verify('신규 가입 계정으로 로그인된다', 웹.경로().startsWith('/auth/'), false, { blocker: true });
  });

  await test.step('애플리케이션 만들기', async () => {
    await new 내앱화면(page).만들고상세열기(앱이름);
    await 목록.열기();
    await verify('승인한 애플리케이션이 목록에 표시된다', await 목록.앱이름(앱이름).isVisible(), true, { blocker: true });
  });

  await test.step('/oauth/authorized_applications 진입', async () => {
    await 목록.열기();
    const 안내 = await verify('안내 "API를 통해 이 계정에 접근 가능한 애플리케이션의 목록입니다"가 노출된다', await 목록.문구('API를 통해 이 계정에 접근 가능한 애플리케이션의 목록입니다').isVisible(), true);
    const 이름 = await verify('앱 이름이 노출된다', await 목록.앱이름(앱이름).isVisible(), true);
    const 삭제 = await verify('[삭제]가 노출된다', await 목록.삭제들.first().isVisible(), true);
    await verify('안내 "API를 통해 이 계정에 접근 가능한 애플리케이션의 목록입니다"와 앱 이름 · [삭제]가 노출된다', 안내 && 이름 && 삭제, true);
  });
});
