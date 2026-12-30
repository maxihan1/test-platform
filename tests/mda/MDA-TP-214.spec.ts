import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 굴려서찾았나, 사용자명 } from './helpers/app.helper.js';
import { 팔로우요청버튼누르기, 팔로우요청알림까지굴리기 } from './helpers/noti-profile.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 팔로우하기 } from './helpers/mastodon-api.helper.js';
import { 계정잠그기 } from './helpers/prep-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 탭줄로돌아가기 } from './helpers/timeline.helper.js';
import { 팔로우목록화면 } from './pages/follow-list.page.js';
import { 홈화면 } from './pages/home.page.js';
import { 알림화면 } from './pages/notifications.page.js';
import { 프로필화면 } from './pages/profile.page.js';

const FN_NOTI_024 = defineCase({
  tcId: 'MDA-FN-NOTI-024',
  name: '[알림] 화면 팔로우 요청 알림의 [확정] 버튼 선택 시 내 [팔로워] 목록에 두 번째 사용자가 표시된다',
  platforms: ['android'],
  precondition: ['잠긴 계정인 일반 회원', '두 번째 사용자가 일반 회원에게 보낸 팔로우 요청 알림'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

const FN_NOTI_025 = defineCase({
  tcId: 'MDA-FN-NOTI-025',
  name: '[알림] 화면 팔로우 요청 알림의 [삭제] 버튼 선택 시 내 [팔로워] 목록에 두 번째 사용자가 표시되지 않는다',
  platforms: ['android'],
  precondition: ['잠긴 계정인 일반 회원', '두 번째 사용자가 다시 보낸 팔로우 요청 알림'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-214',
  name: '잠긴 일반 회원으로 두 번째 사용자의 팔로우 요청을 확정하고 다시 온 요청을 삭제한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_NOTI_024, FN_NOTI_025],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 알림 = new 알림화면(driver);
  const 프로필 = new 프로필화면(driver);
  const 팔로워목록 = new 팔로우목록화면(driver);
  const 회원이름 = 사용자명(회원.아이디);
  const 둘째이름 = 사용자명(둘째.아이디);

  const 요청알림까지 = async (): Promise<boolean> => {
    await 탭줄로돌아가기(driver);
    await 알림.열고탭줄보이기();
    await 알림.맨위로굴리기();
    return 팔로우요청알림까지굴리기(driver, 둘째이름);
  };
  const 내팔로워에보이나 = async (): Promise<boolean> => {
    await 탭줄로돌아가기(driver);
    await 프로필.내프로필열기();
    await 프로필.팔로워누르기();
    await 팔로워목록.떴나();
    return 굴려서찾았나(driver, `@${둘째이름}`, { 목록: 'list' });
  };

  await test.cleanup('두 번째 사용자가 보낸 팔로우 요청 취소, 일반 회원 잠금 해제, 두 번째 사용자의 일반 회원 팔로우 복원', async () => {
    await 팔로우하기(둘째, 회원이름, false);
    await 계정잠그기(회원, false);
    await 팔로우하기(둘째, 회원이름);
  });

  await test.step('홈 화면 진입', async () => {
    await verify('잠긴 계정인 일반 회원', await 계정잠그기(회원), true, { blocker: true });
    await 홈에들어가기(driver);
    await verify('일반 회원 로그인 상태', await new 홈화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(FN_NOTI_024, async () => {
    await test.step('두 번째 사용자가 일반 회원에게 팔로우 요청 보내기', async () => {
      await 팔로우하기(둘째, 회원이름, false);
      await 팔로우하기(둘째, 회원이름);
      await verify('잠긴 계정인 일반 회원', await 계정잠그기(회원), true, { blocker: true });
    });
    await test.step('팔로우 요청 알림의 [확정] 버튼 선택', async () => {
      await verify('두 번째 사용자가 일반 회원에게 보낸 팔로우 요청 알림', await 요청알림까지(), true, { blocker: true });
      await 팔로우요청버튼누르기(driver, 둘째이름, '확정');
      await verify('내 [팔로워] 목록에 두 번째 사용자가 표시된다', await 내팔로워에보이나(), true);
    });
  });

  await test.case(FN_NOTI_025, async () => {
    await test.step('두 번째 사용자가 일반 회원에게 팔로우 요청 다시 보내기', async () => {
      await 팔로우하기(둘째, 회원이름, false);
      await 팔로우하기(둘째, 회원이름);
      await verify('잠긴 계정인 일반 회원', await 계정잠그기(회원), true, { blocker: true });
    });
    await test.step('팔로우 요청 알림의 [삭제] 버튼 선택', async () => {
      await verify('두 번째 사용자가 다시 보낸 팔로우 요청 알림', await 요청알림까지(), true, { blocker: true });
      await 팔로우요청버튼누르기(driver, 둘째이름, '삭제');
      await verify('내 [팔로워] 목록에 두 번째 사용자가 표시되지 않는다', await 내팔로워에보이나(), false);
    });
  });
});
