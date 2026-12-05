import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-PROFILE-014',
  name: '[링크 복사하기] · [멘션] · [개인 멘션] · [컬렉션에 추가…] · [계정 뮤트] · [계정 차단] · [계정 신고] 항목이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 프로필동작화면(page);

  await test.step('일반 회원 로그인 후 hana_photo 프로필 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 화면.관계까지열기('hana_photo');
    await verify('[⋯] 메뉴 버튼이 노출된다', await 화면.메뉴.isVisible(), true, { blocker: true });
  });

  await test.step('팔로우하지 않은 hana_photo 프로필 [⋯] 메뉴 선택', async () => {
    await 화면.메뉴열기();
    const 복사 = await verify('[링크 복사하기] 항목이 노출된다', await 화면.메뉴항목('링크 복사하기').isVisible(), true);
    const 멘션 = await verify('[멘션] 항목이 노출된다', await 화면.메뉴항목(/^멘션$/).isVisible(), true);
    const 개인 = await verify('[개인 멘션] 항목이 노출된다', await 화면.메뉴항목('개인 멘션').isVisible(), true);
    const 컬렉션 = await verify('[컬렉션에 추가…] 항목이 노출된다', await 화면.메뉴항목('컬렉션에 추가…').isVisible(), true);
    const 뮤트 = await verify('[계정 뮤트] 항목이 노출된다', await 화면.메뉴항목('계정 뮤트').isVisible(), true);
    const 차단 = await verify('[계정 차단] 항목이 노출된다', await 화면.메뉴항목('계정 차단').isVisible(), true);
    const 신고 = await verify('[계정 신고] 항목이 노출된다', await 화면.메뉴항목('계정 신고').isVisible(), true);
    await verify('[링크 복사하기] · [멘션] · [개인 멘션] · [컬렉션에 추가…] · [계정 뮤트] · [계정 차단] · [계정 신고] 항목이 노출된다', 복사 && 멘션 && 개인 && 컬렉션 && 뮤트 && 차단 && 신고, true);
  });
});
