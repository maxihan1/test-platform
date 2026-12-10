import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 될때까지 } from '@platform/kit/parts';
import { z } from 'zod';

import { 누르고떠있는창글읽기, 떠있는창글읽기, 서버 } from './helpers/app.helper.js';
import { 스낵바사라질때까지 } from './helpers/noti-profile.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 남의알림종되돌리기, 남의프로필열기, 알림종끄기, 알림종켜기, 알림종켜졌나 } from './helpers/profile.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 프로필화면 } from './pages/profile.page.js';

const UI_PROFILE_037 = defineCase({
  tcId: 'MDA-UI-PROFILE-037',
  name: '"Posts and boosts" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['hana_photo 프로필 [타임라인] 탭'],
  held: '보류 — 프로필 [필터] 메뉴가 별도 창에 그려져 화면 구조에 [Show replies] · [Show boosts] 항목이 없다',
  params: z.object({}),
  expected: null,
});

const FN_PROFILE_020 = defineCase({
  tcId: 'MDA-FN-PROFILE-020',
  name: 'daily_woo 프로필 [알림 종] 버튼 선택 시 "새로운 게시물에 대한 알림을 받을 것입니다." 스낵바가 노출된다',
  platforms: ['android'],
  precondition: ['시드 daily_woo 알림 종 꺼짐 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const FN_PROFILE_021 = defineCase({
  tcId: 'MDA-FN-PROFILE-021',
  name: 'daily_woo 프로필 켜진 [알림 종] 버튼 다시 선택 시 "받지 않게 될 것입니다."로 끝나는 스낵바가 노출된다',
  platforms: ['android'],
  precondition: ['시드 daily_woo 알림 종 켜짐 상태'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-220',
  name: 'hana_photo 타임라인 필터 머리를 보고 daily_woo 알림 종을 켰다 끈다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_PROFILE_020, FN_PROFILE_021, UI_PROFILE_037],
});

test(procedure, async ({ driver, params }) => {
  계정꺼내기(params.loginId, params.loginPassword);
  const 프로필 = new 프로필화면(driver);
  const 종계정 = 'daily_woo';
  const 앱로그비우기 = async (): Promise<void> => {
    await driver.getLogs('logcat');
  };
  const 앱로그에팔로우요청있나 = async (): Promise<boolean> =>
    (await driver.getLogs('logcat')).some((줄) => JSON.stringify(줄).includes(서버) && /\/api\/v1\/accounts\/\d+\/follow(?![a-z_])/.test(JSON.stringify(줄)));

  await test.cleanup('daily_woo 알림 종 끄기', async () => {
    await 남의알림종되돌리기(driver, 종계정);
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    await verify('일반 회원 로그인 상태', await new 홈화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(FN_PROFILE_020, async () => {
    await test.step('daily_woo 알림 종 꺼짐 상태로 맞추기', async () => {
      await 남의프로필열기(driver, 종계정);
      await 알림종끄기(driver);
      await verify('시드 daily_woo 알림 종 꺼짐 상태', await 알림종켜졌나(driver), false, { blocker: true });
    });
    await test.step('daily_woo 프로필 [알림 종] 버튼 선택', async () => {
      await 앱로그비우기();
      const 스낵바 = await 누르고떠있는창글읽기(driver, () => 프로필.알림종누르기(), '새로운 게시물에 대한 알림을 받을 것입니다.', 3_000);
      await verify('앱 로그에 daily_woo 알림 종 켜기 요청이 남는다', await 될때까지(driver, 앱로그에팔로우요청있나, 10_000), true);
      if (스낵바 === '') await verify.unread('"새로운 게시물에 대한 알림을 받을 것입니다." 스낵바가 노출된다', '선택 직후 뜬 스낵바가 금방 사라져 글을 못 읽었다');
      else await verify('"새로운 게시물에 대한 알림을 받을 것입니다." 스낵바가 노출된다', 스낵바.includes('새로운 게시물에 대한 알림을 받을 것입니다.'), true);
    });
  });

  await test.case(FN_PROFILE_021, async () => {
    await test.step('daily_woo 알림 종 켜짐 상태로 맞추기', async () => {
      await 남의프로필열기(driver, 종계정);
      await 알림종켜기(driver);
      await 스낵바사라질때까지(driver);
      await verify('시드 daily_woo 알림 종 켜짐 상태', await 알림종켜졌나(driver), true, { blocker: true });
    });
    await test.step('켜진 [알림 종] 버튼 다시 선택', async () => {
      await 앱로그비우기();
      const 스낵바 = await 누르고떠있는창글읽기(driver, () => 프로필.알림종누르기(), '받지 않게 될 것입니다.', 3_000);
      await verify('앱 로그에 daily_woo 알림 종 끄기 요청이 남는다', await 될때까지(driver, 앱로그에팔로우요청있나, 10_000), true);
      if (스낵바 === '') await verify.unread('"받지 않게 될 것입니다."로 끝나는 스낵바가 노출된다', '선택 직후 뜬 스낵바가 금방 사라져 글을 못 읽었다');
      else await verify('"받지 않게 될 것입니다."로 끝나는 스낵바가 노출된다', 스낵바.trim().endsWith('받지 않게 될 것입니다.'), true);
    });
  });

  await test.case(UI_PROFILE_037, async () => {
    await test.step('[Posts and boosts] 머리까지 스크롤', async () => {
      await 남의프로필열기(driver, 'hana_photo');
      await verify('hana_photo 프로필 [타임라인] 탭', await 프로필.탭선택됐나('타임라인'), true, { blocker: true });
      await 프로필.필터머리까지굴리기();
      await verify('"Posts and boosts" 문구가 노출된다', await 프로필.필터머리읽기(), 'Posts and boosts');
      await verify('[Posts and boosts] 옆에 필터 버튼이 노출된다', await 프로필.필터버튼보이나(), true);
    });
    await test.step('[Posts and boosts] 필터 버튼 선택', async () => {
      await 프로필.필터버튼누르기();
      await verify('[Show replies] 체크 항목이 노출된다', await 떠있는창글읽기(driver, 'Show replies', 5_000), 'Show replies');
      await verify('[Show boosts] 체크 항목이 노출된다', await 떠있는창글읽기(driver, 'Show boosts', 5_000), 'Show boosts');
      await driver.back();
    });
  });
});
