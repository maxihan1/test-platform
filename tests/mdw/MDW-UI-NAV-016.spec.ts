import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내번호 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 외관설정화면 } from './pages/discover-settings.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-NAV-016',
  name: '설정 왼쪽 메뉴에 [마스토돈으로 돌아가기] · [공개 프로필] · [환경설정] · [계정] · [로그아웃] 항목이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 외관설정화면(page);

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await verify('로그인 계정 번호가 확인된다', (await 내번호(page)).length > 0, true, { blocker: true });
  });

  await test.step('[환경설정] 화면 진입', async () => {
    await 화면.열기();
    const 돌아가기 = await verify('[마스토돈으로 돌아가기] 항목이 노출된다', await 화면.설정.항목('마스토돈으로 돌아가기').isVisible(), true);
    const 공개프로필 = await verify('[공개 프로필] 항목이 노출된다', await 화면.설정.항목('공개 프로필').isVisible(), true);
    const 환경설정 = await verify('[환경설정] 항목이 노출된다', await 화면.설정.항목('환경설정').isVisible(), true);
    const 계정 = await verify('[계정] 항목이 노출된다', await 화면.설정.항목(/^계정$/).isVisible(), true);
    const 로그아웃 = await verify('[로그아웃] 항목이 노출된다', await 화면.설정.항목('로그아웃').isVisible(), true);
    await verify('설정 왼쪽 메뉴에 [마스토돈으로 돌아가기] · [공개 프로필] · [환경설정] · [계정] · [로그아웃] 항목이 노출된다', 돌아가기 && 공개프로필 && 환경설정 && 계정 && 로그아웃, true);
  });
});
