import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 알림화면 } from './pages/notifications.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-NOTI-002',
  name: '알림 설정 [모든 범주 표시] 켜기 시 빠른 필터에 [좋아요] · [부스트] · [팔로우] · [설문 결과] 항목이 표시된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 홈 = new 홈화면(page);
  const 알림 = new 알림화면(page);

  await test.step('신규 가입 계정으로 로그인', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await 홈.메뉴.그려질때까지();
    await verify('[메인] 메뉴가 노출된다', await 홈.메뉴.메인.isVisible(), true, { blocker: true });
  });

  await test.step('[알림] 화면 진입', async () => {
    await 알림.열기();
    await verify('[알림] 머리말 설정 버튼이 노출된다', await 알림.설정버튼.isVisible(), true, { blocker: true });
  });

  await test.step('알림 설정 [모든 범주 표시] 켜기', async () => {
    await 알림.설정열기();
    await 알림.모든범주표시켜기();
    const 좋아요있음 = await 알림.빠른필터('좋아요').waitFor({ timeout: 10_000 }).then(() => true, () => false);
    const 좋아요 = await verify('빠른 필터에 [좋아요] 항목이 표시된다', 좋아요있음, true);
    const 부스트 = await verify('빠른 필터에 [부스트] 항목이 표시된다', await 알림.빠른필터('부스트').isVisible(), true);
    const 팔로우 = await verify('빠른 필터에 [팔로우] 항목이 표시된다', await 알림.빠른필터('팔로우').isVisible(), true);
    const 설문 = await verify('빠른 필터에 [설문 결과] 항목이 표시된다', await 알림.빠른필터('설문 결과').isVisible(), true);
    await verify('빠른 필터에 [좋아요] · [부스트] · [팔로우] · [설문 결과] 항목이 표시된다', 좋아요 && 부스트 && 팔로우 && 설문, true);
  });
});
