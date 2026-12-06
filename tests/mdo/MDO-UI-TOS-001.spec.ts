import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 이용약관화면 } from './pages/terms-of-service.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-TOS-001',
  name: '상단 탭 [현재] · [초안] · [역사] 가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 이용약관화면(page);

  await test.step('이용 약관 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[이용 약관] 화면 제목이 노출된다', (await 화면.틀.제목.textContent())?.trim() ?? '', '이용 약관', { blocker: true });
    const 확인1 = await verify('[현재] 탭이 노출된다', await 화면.탭('현재').isVisible(), true);
    const 확인2 = await verify('[초안] 탭이 노출된다', await 화면.탭('초안').isVisible(), true);
    const 확인3 = await verify('[역사] 탭이 노출된다', await 화면.탭('역사').isVisible(), true);
    await verify('상단 탭 [현재] · [초안] · [역사] 가 노출된다', 확인1 && 확인2 && 확인3, true);
  });
});
