import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 브랜딩설정화면계정 } from './pages/settings-branding-accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-COMMON-006',
  name: '[변경 사항을 저장] 선택 시 "정상적으로 변경되었습니다!" 알림이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 서버 설정 브랜딩 탭'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 브랜딩설정화면계정(page);

  await test.step('서버 설정 브랜딩 탭 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[변경 사항을 저장] 버튼이 노출된다', await 화면.저장.isVisible(), true, { blocker: true });
  });

  await test.step('[변경 사항을 저장] 선택', async () => {
    await 화면.저장누르기();
    await verify('"정상적으로 변경되었습니다!" 알림이 노출된다', await 화면.틀.알림.글('정상적으로 변경되었습니다!').isVisible(), true);
  });
});
