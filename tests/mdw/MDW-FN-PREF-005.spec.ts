import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내용경고글찾기 } from './helpers/post-find.helper.js';
import { 신규계정로그인 } from './helpers/account.helper.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';
import { 환경설정화면 } from './pages/preferences.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PREF-005',
  name: 'seoyeon_books 내용 경고 글 진입 시 내용 경고 글 본문이 펼쳐져 표시된다',
  precondition: ['내용 경고 글 항상 펼치기를 켠 신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 웹 = new 계정확인웹화면(page);
  const 설정 = new 환경설정화면(page);

  await test.step('신규 가입 계정으로 로그인', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await verify('신규 가입 계정으로 로그인된다', 웹.경로().startsWith('/auth/'), false, { blocker: true });
  });

  await test.step('내용 경고 글 항상 펼치기 켜기', async () => {
    await 설정.열기('외관');
    await 설정.확인칸('내용 경고로 표시된 게시물을 항상 펼치기').check();
    await 설정.저장하기();
    await verify('내용 경고 글 항상 펼치기가 켜진다', await 설정.켜짐(설정.확인칸('내용 경고로 표시된 게시물을 항상 펼치기')), true, { blocker: true });
  });

  await test.step('seoyeon_books 내용 경고 글 진입', async () => {
    const 글 = await 내용경고글찾기(page, 'seoyeon_books');
    await 웹.글열기(글.url);
    await verify('내용 경고 글 본문이 펼쳐져 표시된다', await 웹.내용경고접기보임(), true);
  });
});
