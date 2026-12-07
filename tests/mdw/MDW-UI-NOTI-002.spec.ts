import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 알림화면 } from './pages/notifications.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-NOTI-002',
  name: '열 설정에 [데스크탑 알림] · [효과음 재생] · [그룹화] · [빠른 필터 막대] 항목이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 알림 = new 알림화면(page);

  await test.step('일반 회원 로그인 후 [알림] 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 알림.열기();
    await verify('[알림] 머리말 설정 버튼이 노출된다', await 알림.설정버튼.isVisible(), true, { blocker: true });
  });

  await test.step('[알림] 머리말 설정 버튼 선택', async () => {
    await 알림.설정열기();
    const 데스크탑 = await verify('[데스크탑 알림] 항목이 노출된다', await 알림.열설정항목('데스크탑 알림').isVisible(), true);
    const 효과음 = await verify('[효과음 재생] 항목이 노출된다', await 알림.열설정항목('효과음 재생').isVisible(), true);
    const 그룹화 = await verify('[그룹화] 항목이 노출된다', await 알림.열설정항목('그룹화').isVisible(), true);
    const 막대 = await verify('[빠른 필터 막대] 항목이 노출된다', await 알림.빠른필터막대.isVisible(), true);
    await verify('열 설정에 [데스크탑 알림] · [효과음 재생] · [그룹화] · [빠른 필터 막대] 항목이 노출된다', 데스크탑 && 효과음 && 그룹화 && 막대, true);
  });
});
