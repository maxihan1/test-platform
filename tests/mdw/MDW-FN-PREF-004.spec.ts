import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 미디어글찾기 } from './helpers/post-find.helper.js';
import { 신규계정로그인 } from './helpers/account.helper.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';
import { 환경설정화면 } from './pages/preferences.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PREF-004',
  name: 'hana_photo 민감한 미디어 글 진입 후 내용 경고 [더 보기] 선택 시 민감한 미디어가 가려지지 않고 표시된다',
  precondition: ['미디어 표시를 모두 보이기로 저장한 신규 가입 계정 로그인 상태'],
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

  await test.step('미디어 표시 모두 보이기 저장', async () => {
    await 설정.열기('외관');
    await 설정.단일선택('민감함으로 표시된 미디어를 포함하여 모든 미디어를 경고 없이 보여줍니다').check();
    await 설정.저장하기();
    await verify('미디어 표시 모두 보이기가 저장된다', await 설정.켜짐(설정.단일선택('민감함으로 표시된 미디어를 포함하여 모든 미디어를 경고 없이 보여줍니다')), true, { blocker: true });
  });

  await test.step('hana_photo 민감한 미디어 글 진입 후 내용 경고 [더 보기] 선택', async () => {
    const 글 = await 미디어글찾기(page, 'hana_photo', true);
    await 웹.글열기(글.url);
    await 웹.내용경고더보기().click();
    await 웹.내용경고접기().waitFor();
    await verify('민감한 미디어가 가려지지 않고 표시된다', await 웹.미디어숨기기보임(), true);
  });
});
