import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';
import { 초대화면 } from './pages/invites.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-INVITE-001',
  name: '[초대 링크 생성하기] 선택 시 초대 목록에 "이용 수" · "만료"와 [비활성화]가 든 줄이 표시된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 웹 = new 계정확인웹화면(page);
  const 화면 = new 초대화면(page);

  await test.step('신규 가입 계정으로 로그인', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await verify('신규 가입 계정으로 로그인된다', 웹.경로().startsWith('/auth/'), false, { blocker: true });
  });

  await test.step('설정 [초대] 진입', async () => {
    await 화면.열기();
    await verify('[초대 링크 생성하기]가 노출된다', await 화면.생성.isVisible(), true, { blocker: true });
  });

  await test.step('[초대 링크 생성하기] 선택', async () => {
    const 링크 = await 화면.새초대만들기();
    const 이용 = await verify('"이용 수"가 노출된다', await 화면.표머리('이용 수').isVisible(), true);
    const 만료 = await verify('"만료"가 노출된다', await 화면.표머리('만료').isVisible(), true);
    const 끄기 = await verify('[비활성화]가 든 줄이 표시된다', await 화면.줄비활성화(링크).isVisible(), true);
    await verify('초대 목록에 "이용 수" · "만료"와 [비활성화]가 든 줄이 표시된다', 이용 && 만료 && 끄기, true);
  });
});
