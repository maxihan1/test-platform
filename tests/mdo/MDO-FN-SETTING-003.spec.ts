import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 서버설정외관화면 } from './pages/settings-appearance.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-SETTING-003',
  name: '[변경 사항을 저장] 선택 시 외관 탭이 다시 노출되고 "정상적으로 변경되었습니다!" 알림이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 서버 설정 외관 탭'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    성공문구: z.string().describe('저장 성공 알림').default('정상적으로 변경되었습니다!'),
    외관주소: z.string().describe('외관 탭 주소').default('/admin/settings/appearance'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 서버설정외관화면(page);

  await test.step('서버 설정 외관 탭 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[기본 테마] 선택 상자가 노출된다', await 화면.기본테마선택.isVisible(), true, { blocker: true });
  });

  await test.step('[변경 사항을 저장] 선택', async () => {
    await 화면.저장();
    const 탭 = await verify('외관 탭이 다시 노출된다', new URL(page.url()).pathname === expected.외관주소 && (await 화면.기본테마선택.isVisible()), true);
    const 알림 = await verify('"정상적으로 변경되었습니다!" 저장 알림이 노출된다', await 화면.틀.알림.글(expected.성공문구).isVisible(), true);
    await verify('외관 탭이 다시 노출되고 "정상적으로 변경되었습니다!" 알림이 노출된다', 탭 && 알림, true);
  });
});
