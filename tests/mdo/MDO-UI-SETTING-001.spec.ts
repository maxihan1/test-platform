import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 서버설정브랜딩화면 } from './pages/settings-branding.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-SETTING-001',
  name: '탭 [브랜딩] · [정보] · [가입] · [발견하기] · [콘텐츠 보존기한] · [외관] 6개가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 서버설정브랜딩화면(page);

  await test.step('서버 설정 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[서버 설정] 화면 제목이 노출된다', (await 화면.틀.제목.textContent())?.trim() ?? '', '서버 설정', { blocker: true });
    const 확인1 = await verify('[브랜딩] 탭이 노출된다', await 화면.탭('브랜딩').isVisible(), true);
    const 확인2 = await verify('[정보] 탭이 노출된다', await 화면.탭('정보').isVisible(), true);
    const 확인3 = await verify('[가입] 탭이 노출된다', await 화면.탭('가입').isVisible(), true);
    const 확인4 = await verify('[발견하기] 탭이 노출된다', await 화면.탭('발견하기').isVisible(), true);
    const 확인5 = await verify('[콘텐츠 보존기한] 탭이 노출된다', await 화면.탭('콘텐츠 보존기한').isVisible(), true);
    const 확인6 = await verify('[외관] 탭이 노출된다', await 화면.탭('외관').isVisible(), true);
    await verify('탭 [브랜딩] · [정보] · [가입] · [발견하기] · [콘텐츠 보존기한] · [외관] 6개가 노출된다', 확인1 && 확인2 && 확인3 && 확인4 && 확인5 && 확인6, true);
  });
});
