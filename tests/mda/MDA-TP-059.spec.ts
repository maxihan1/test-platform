import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 권한상태에서, 권한창답하기, 앱다시켜기 } from '@platform/kit/parts';
import { z } from 'zod';

import { 꾸러미 } from './helpers/app.helper.js';
import { 홈으로 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 권한창떴나 } from './helpers/push.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 알림설정화면 } from './pages/notification-settings.page.js';

const UI_NOTISET_005 = defineCase({
  tcId: 'MDA-UI-NOTISET-005',
  name: '"어디에서든 업데이트를 확인할 수 있도록 기기 설정에서 알림 켜기" 배너가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 알림 권한 거부 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const FN_NOTISET_001 = defineCase({
  tcId: 'MDA-FN-NOTISET-001',
  name: '[알림 설정] 화면 알림 권한 거부 상태로 [모두 일시 중지] 스위치 켜기 시 [모두 일시 중지] 스위치가 비활성화되어 선택해도 창이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 알림 권한 거부 상태'],
  techniques: ['오류 추정'],
  params: z.object({}),
  expected: null,
});

const FN_NOTISET_002 = defineCase({
  tcId: 'MDA-FN-NOTISET-002',
  name: '[홈] 화면 로그인된 채 앱 시작 시 앱 시작 직후 알림 권한 창이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 알림 권한을 받은 적 없는 새 설치 상태', '일반 회원 로그인 상태; 알림 권한을 한 번 거부한 상태'],
  techniques: ['오류 추정'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-059',
  name: '알림 권한을 거둔 채 알림 설정을 열어 보고 권한 창이 언제 뜨는지 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_NOTISET_005, FN_NOTISET_001, FN_NOTISET_002],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 홈 = new 홈화면(driver);
  const 설정 = new 알림설정화면(driver);
  const 알림권한 = 'android.permission.POST_NOTIFICATIONS';
  const 배너 = '어디에서든 업데이트를 확인할 수 있도록 기기 설정에서 알림 켜기';

  const 설정열기 = async (): Promise<void> => {
    await 홈.떴나(30_000);
    await 홈으로(driver);
    await 설정.홈에서열기(회원.아이디);
  };

  await test.cleanup('치울 것 없음 — 알림 권한은 구간이 끝나면 kit 이 되돌린다', async () => undefined);

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_NOTISET_005, async () => {
    await test.step('알림 권한 거부 상태로 [알림] 설정 화면 진입', async () => {
      await 권한상태에서(driver, { 뺀다: [알림권한] }, async () => {
        await 설정열기();
        await verify('[알림 설정] 화면이 노출된다', await 설정.떴나(), true, { blocker: true });
        await 설정.맨위로굴리기();
        const 글들 = await 설정.화면글자들();
        await verify('"어디에서든 업데이트를 확인할 수 있도록 기기 설정에서 알림 켜기" 배너가 노출된다', 글들.includes(배너), true);
        await verify('배너에 [알림 설정으로 이동] 버튼이 노출된다', 글들.includes('알림 설정으로 이동'), true);
      });
      await 홈.떴나(30_000);
    });
  });

  await test.case(FN_NOTISET_001, async () => {
    await test.step('알림 권한 거부 상태로 [모두 일시 중지] 스위치 켜기', async () => {
      await 권한상태에서(driver, { 뺀다: [알림권한] }, async () => {
        await 설정열기();
        await verify('[알림 설정] 화면이 노출된다', await 설정.떴나(), true, { blocker: true });
        const 스위치켜짐 = (await driver.$(알림설정화면.일시중지스위치).getAttribute('enabled')) === 'true';
        await 설정.일시중지스위치누르기();
        const 창 = await 설정.창떴나(5_000);
        await verify('[모두 일시 중지] 스위치가 비활성화되어 선택해도 창이 노출되지 않는다', !스위치켜짐 && !창, true);
        if (await 설정.창떴나(1_000)) await 설정.창닫기();
      });
      await 홈.떴나(30_000);
    });
  });

  await test.case(FN_NOTISET_002, async () => {
    await test.step('로그인된 채 앱 시작', async () => {
      await 권한상태에서(driver, { 뺀다: [알림권한] }, async () => {
        await 앱다시켜기(driver, 꾸러미);
        const 권한창 = await 권한창떴나(driver, 8_000);
        if (권한창) await 권한창답하기(driver, '거부');
        await verify('[홈] 화면에 [새 게시물] 버튼이 노출된다', await 홈.떴나(30_000), true, { blocker: true });
        await verify('앱 시작 직후 알림 권한 창이 노출된다', 권한창, true);
      });
      await 홈.떴나(30_000);
    });
    await test.step('권한 거부 뒤 [알림] 설정 화면 다시 진입', async () => {
      await 권한상태에서(driver, { 뺀다: [알림권한] }, async () => {
        await 설정열기();
        await 설정.맨위로굴리기();
        await verify('알림 권한이 필요한 이유 안내가 노출된다', (await 설정.화면글자들()).includes(배너), true);
      });
      await 홈.떴나(30_000);
    });
  });
});
