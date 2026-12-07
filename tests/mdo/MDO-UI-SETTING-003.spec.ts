import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 서버설정브랜딩화면 } from './pages/settings-branding.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-SETTING-003',
  name: '[서버 이름] · [연락 받을 관리자 사용자명] · [연락처 이메일] · [서버 설명] · [서버 썸네일] · [파비콘] · [앱 아이콘] · [새 방문자를 위한 랜딩 페이지] 항목이 노출된다',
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

  await test.step('서버 설정 브랜딩 탭 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[서버 설정] 화면 제목이 노출된다', (await 화면.틀.제목.textContent())?.trim() ?? '', '서버 설정', { blocker: true });
    const 확인1 = await verify('[서버 이름] 항목이 노출된다', await 화면.서버이름칸.isVisible(), true);
    const 확인2 = await verify('[연락 받을 관리자 사용자명] 항목이 노출된다', await 화면.연락사용자명칸.isVisible(), true);
    const 확인3 = await verify('[연락처 이메일] 항목이 노출된다', await 화면.연락처이메일칸.isVisible(), true);
    const 확인4 = await verify('[서버 설명] 항목이 노출된다', await 화면.서버설명칸.isVisible(), true);
    const 확인5 = await verify('[서버 썸네일] 항목이 노출된다', await 화면.서버썸네일.isVisible(), true);
    const 확인6 = await verify('[파비콘] 항목이 노출된다', await 화면.파비콘.isVisible(), true);
    const 확인7 = await verify('[앱 아이콘] 항목이 노출된다', await 화면.앱아이콘.isVisible(), true);
    const 확인8 = await verify('[새 방문자를 위한 랜딩 페이지] 항목이 노출된다', await 화면.랜딩페이지제목.isVisible(), true);
    await verify('[서버 이름] · [연락 받을 관리자 사용자명] · [연락처 이메일] · [서버 설명] · [서버 썸네일] · [파비콘] · [앱 아이콘] · [새 방문자를 위한 랜딩 페이지] 항목이 노출된다', 확인1 && 확인2 && 확인3 && 확인4 && 확인5 && 확인6 && 확인7 && 확인8, true);
  });
});
