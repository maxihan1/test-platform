import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 권한상태에서, 권한창답하기, 앱다시켜기, 키누르기 } from '@platform/kit/parts';
import { z } from 'zod';

import { 꾸러미, 사용자명 } from './helpers/app.helper.js';
import { 탭줄로돌아가기, 홈으로 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글올리기, 내글비우기 } from './helpers/mastodon-api.helper.js';
import { 권한창떴나, 알림창닫기, 푸시뜰때까지 } from './helpers/push.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 알림설정화면 } from './pages/notification-settings.page.js';
import { 알림화면 } from './pages/notifications.page.js';

const FN_PERM_006 = defineCase({
  tcId: 'MDA-FN-PERM-006',
  name: '[알림] 화면 하단 [알림] 탭 선택 시 [알림] 탭에 두 번째 사용자의 멘션 알림이 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 알림 권한(POST_NOTIFICATIONS) 거부 상태; 두 번째 사용자가 일반 회원을 멘션한 글 1건'],
  techniques: ['동등 분할'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

const FN_PERM_004 = defineCase({
  tcId: 'MDA-FN-PERM-004',
  name: '[알림] 화면 알림 권한 창에서 거부 후 알림 기능 다시 사용 시 알림 권한 창이 앱 실행 직후가 아니라 알림 기능을 처음 쓸 때 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 알림 권한 미허용 상태'],
  techniques: ['오류 추정'],
  params: z.object({}),
  expected: null,
});

const FN_PERM_005 = defineCase({
  tcId: 'MDA-FN-PERM-005',
  name: '[알림] 화면 앱을 내린 상태로 멘션 도착 대기 시 디바이스 알림 창에 멘션 푸시가 표시되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 알림 권한(POST_NOTIFICATIONS) 거부 상태; 두 번째 사용자가 일반 회원을 멘션한 글 1건'],
  techniques: ['동등 분할'],
  held: '보류 — 푸시 알림이 오지 않음 — 두 번째 사용자가 개인 멘션을 게시해도 알림창에 Mastodon 푸시가 없다 (해 본 것: 20261205080841549-푸시-멘션-알림창.json · 두 번째 사용자 멘션 2번 · 알림창 2번)',
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-178',
  name: '알림 권한을 거부한 채 앱을 쓰며 알림 탭과 권한 창을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_PERM_006, FN_PERM_004, FN_PERM_005],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 홈 = new 홈화면(driver);
  const 알림 = new 알림화면(driver);
  const 설정 = new 알림설정화면(driver);
  const 알림권한 = 'android.permission.POST_NOTIFICATIONS';
  const 멘션글 = 'QA MDA-TP-178 멘션';
  const 배너 = '어디에서든 업데이트를 확인할 수 있도록 기기 설정에서 알림 켜기';

  const 알림열기 = async (): Promise<void> => {
    await 홈.떴나(30_000);
    await 탭줄로돌아가기(driver);
    await 알림.열기();
  };

  await test.cleanup('두 번째 사용자가 올린 QA MDA-TP-178 글 삭제', async () => {
    await 내글비우기(둘째, 'QA MDA-TP-178');
  });

  await test.step('홈 화면 진입', async () => {
    await 글올리기(둘째, `@${사용자명(회원.아이디)} ${멘션글}`);
    await 홈에들어가기(driver);
  });

  await test.case(FN_PERM_006, async () => {
    await test.step('하단 [알림] 탭 선택', async () => {
      await 권한상태에서(driver, { 뺀다: [알림권한] }, async () => {
        await 알림열기();
        await verify('[알림] 화면이 노출된다', await 알림.떴나(), true, { blocker: true });
        await verify('[알림] 탭에 두 번째 사용자의 멘션 알림이 표시된다', await 알림.알림뜰때까지(멘션글), true);
      });
      await 홈.떴나(30_000);
    });
  });

  await test.case(FN_PERM_004, async () => {
    await test.step('알림 권한 창에서 거부 후 알림 기능 다시 사용', async () => {
      await 권한상태에서(driver, { 뺀다: [알림권한] }, async () => {
        await 앱다시켜기(driver, 꾸러미);
        const 시작직후 = await 권한창떴나(driver, 6_000);
        await 알림열기();
        await verify('[알림] 화면이 노출된다', await 알림.떴나(), true, { blocker: true });
        await 홈으로(driver);
        await 설정.홈에서열기(회원.아이디);
        await 설정.일시중지스위치누르기();
        const 기능때 = await 권한창떴나(driver, 8_000);
        await verify('알림 권한 창이 앱 실행 직후가 아니라 알림 기능을 처음 쓸 때 노출된다', !시작직후 && 기능때, true);
        await 권한창답하기(driver, '거부');
        if (await 설정.창떴나(2_000)) await 설정.창닫기();
        await 설정.맨위로굴리기();
        await verify('거부 뒤 알림 기능을 다시 쓸 때 알림 권한이 필요한 이유 안내가 표시된다', (await 설정.화면글자들()).includes(배너), true);
      });
      await 홈.떴나(30_000);
    });
  });

  await test.case(FN_PERM_005, async () => {
    await test.step('앱을 내린 상태로 멘션 도착 대기', async () => {
      await 권한상태에서(driver, { 뺀다: [알림권한] }, async () => {
        await 알림열기();
        await verify('[알림] 화면이 노출된다', await 알림.떴나(), true, { blocker: true });
        await 키누르기(driver, '홈');
        await 글올리기(둘째, `@${사용자명(회원.아이디)} ${멘션글} 둘`);
        await verify('디바이스 알림 창에 멘션 푸시가 표시되지 않는다', await 푸시뜰때까지(driver, `${멘션글} 둘`), false);
        await 알림창닫기(driver);
      });
      await 홈.떴나(30_000);
    });
  });
});
