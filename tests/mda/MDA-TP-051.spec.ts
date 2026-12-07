import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 탭줄로돌아가기 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 알림요청화면 } from './pages/notification-requests.page.js';
import { 알림화면 } from './pages/notifications.page.js';

const FN_NOTI_021 = defineCase({
  tcId: 'MDA-FN-NOTI-021',
  name: '[알림 요청] 화면 filt_hong 요청 행의 해제(X) 버튼 선택 시 "로부터의 알림이 해제되었습니다." 스낵바가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 filt_hong 의 걸러진 알림 요청'],
  held: '보류 — 두 번째 계정 없음 — filt_hong 의 알림 요청을 앞 실행이 처리해 [필터링된 알림]에 없고 filt_hong 암호가 없어 다시 만들 수 없다',
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-051',
  name: '필터링된 알림 목록에서 filt_hong 요청을 해제한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_NOTI_021],
});

test(procedure, async ({ driver, params }) => {
  계정꺼내기(params.loginId, params.loginPassword);
  const 알림 = new 알림화면(driver);
  const 요청 = new 알림요청화면(driver);

  await test.cleanup('치울 것 없음 — filt_hong 요청 해제는 시드 예외로 실행 준비가 되살린다', async () => undefined);

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_NOTI_021, async () => {
    await test.step('filt_hong 요청 행의 해제(X) 버튼 선택', async () => {
      await 탭줄로돌아가기(driver);
      await 알림.열기();
      await 알림.맨위로굴리기();
      await 알림.필터링줄누르기();
      await verify('[알림 요청] 화면이 노출된다', await 요청.칸보이나('@filt_hong', '해제'), true, { blocker: true });
      await 요청.해제누르기('@filt_hong');
      await verify('"로부터의 알림이 해제되었습니다." 스낵바가 노출된다', (await 요청.스낵바읽기()).includes('로부터의 알림이 해제되었습니다.'), true);
    });
  });
});
