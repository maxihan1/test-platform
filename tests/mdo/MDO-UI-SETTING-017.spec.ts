import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 서버설정외관화면 } from './pages/settings-appearance.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-SETTING-017',
  name: '[기본 테마] · [사용자 정의 CSS] · [사용자 정의 마스코트 (legacy)] 항목이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 서버설정외관화면(page);

  await test.step('서버 설정 외관 탭 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[서버 설정] 화면 제목이 노출된다', (await 화면.틀.제목.textContent())?.trim() ?? '', '서버 설정', { blocker: true });
    const 확인1 = await verify('[기본 테마] 항목이 노출된다', await 화면.기본테마선택.isVisible(), true);
    const 확인2 = await verify('[사용자 정의 CSS] 항목이 노출된다', await 화면.사용자CSS칸.isVisible(), true);
    const 확인3 = await verify('[사용자 정의 마스코트 (legacy)] 항목이 노출된다', await 화면.마스코트.isVisible(), true);
    await verify('[기본 테마] · [사용자 정의 CSS] · [사용자 정의 마스코트 (legacy)] 항목이 노출된다', 확인1 && 확인2 && 확인3, true);
  });
});
