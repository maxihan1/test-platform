import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 사람프로필로 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 프로필메뉴 } from './pages/profile-menu.page.js';
import { 프로필화면 } from './pages/profile.page.js';
import { 글메뉴 } from './pages/status-menu.page.js';

const UI_BOOKMARK_007 = defineCase({
  tcId: 'MDA-UI-BOOKMARK-007',
  name: '"Remove follower?" 확인 창이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 fan_ryu 가 일반 회원을 팔로우한 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-063',
  name: '나를 팔로우하는 fan_ryu 프로필에서 팔로워 제거 확인 창을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_BOOKMARK_007],
});

test(procedure, async ({ driver, params }) => {
  계정꺼내기(params.loginId, params.loginPassword);
  const 프로필 = new 프로필화면(driver);
  const 메뉴 = new 글메뉴(driver);
  const 프로필메뉴판 = new 프로필메뉴(driver);

  await test.cleanup('치울 것 없음 — 팔로워 제거 확인 창은 취소한다', async () => undefined);

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_BOOKMARK_007, async () => {
    await test.step('시드 fan_ryu 프로필 메뉴의 팔로워 제거 항목 선택', async () => {
      await 사람프로필로(driver, 'fan_ryu');
      await 프로필.추가옵션누르기();
      await verify('[프로필] 화면이 노출된다', await 프로필메뉴판.떴나(), true, { blocker: true });
      await 프로필메뉴판.끝까지굴리기();
      const 항목 = (await 프로필메뉴판.항목글자들()).find((글) => 글.includes('팔로워') || /follower/i.test(글));
      await 프로필메뉴판.항목누르기(항목 ?? '팔로워 제거');
      const 시트 = await 메뉴.시트떴나(5_000);
      const 제목 = 시트 ? await 메뉴.시트제목읽기() : await 메뉴.확인창제목읽기();
      await verify('"Remove follower?" 확인 창이 노출된다', 제목, 'Remove follower?');
      await driver.back();
    });
  });
});
