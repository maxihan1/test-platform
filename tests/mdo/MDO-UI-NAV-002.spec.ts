import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 대시보드화면 } from './pages/dashboard.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-NAV-002',
  name: '사이드바 위쪽에 [공개 프로필] · [개인정보와 도달] · [환경설정] · [팔로잉과 팔로워] · [필터] · [게시물 자동 삭제] · [계정] · [가져오기 & 내보내기] · [초대] · [개발] 메뉴가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
  }),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 대시보드화면(page);

  await test.step('대시보드 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('대시보드 제목이 노출된다', await 화면.틀.제목.textContent().then((t) => t?.trim() ?? ''), '대시보드', { blocker: true });
    const 보임1 = await verify('[공개 프로필] 메뉴가 노출된다', await 화면.사이드바메뉴보임('공개 프로필'), true);
    const 보임2 = await verify('[개인정보와 도달] 메뉴가 노출된다', await 화면.사이드바메뉴보임('개인정보와 도달'), true);
    const 보임3 = await verify('[환경설정] 메뉴가 노출된다', await 화면.사이드바메뉴보임('환경설정'), true);
    const 보임4 = await verify('[팔로잉과 팔로워] 메뉴가 노출된다', await 화면.사이드바메뉴보임('팔로잉과 팔로워'), true);
    const 보임5 = await verify('[필터] 메뉴가 노출된다', await 화면.사이드바메뉴보임('필터'), true);
    const 보임6 = await verify('[게시물 자동 삭제] 메뉴가 노출된다', await 화면.사이드바메뉴보임('게시물 자동 삭제'), true);
    const 보임7 = await verify('[계정] 메뉴가 노출된다', await 화면.사이드바메뉴보임('계정'), true);
    const 보임8 = await verify('[가져오기 & 내보내기] 메뉴가 노출된다', await 화면.사이드바메뉴보임('가져오기 & 내보내기'), true);
    const 보임9 = await verify('[초대] 메뉴가 노출된다', await 화면.사이드바메뉴보임('초대'), true);
    const 보임10 = await verify('[개발] 메뉴가 노출된다', await 화면.사이드바메뉴보임('개발'), true);
    await verify('사이드바 위쪽에 [공개 프로필] · [개인정보와 도달] · [환경설정] · [팔로잉과 팔로워] · [필터] · [게시물 자동 삭제] · [계정] · [가져오기 & 내보내기] · [초대] · [개발] 메뉴가 노출된다', 보임1 && 보임2 && 보임3 && 보임4 && 보임5 && 보임6 && 보임7 && 보임8 && 보임9 && 보임10, true);
  });
});
