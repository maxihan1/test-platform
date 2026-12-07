import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 굴려서찾았나, 사용자명 } from './helpers/app.helper.js';
import { 글카드요소, 목록글자있나, 탭줄로돌아가기 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 팔로우하기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 팔로우목록화면 } from './pages/follow-list.page.js';
import { 알림화면 } from './pages/notifications.page.js';
import { 프로필화면 } from './pages/profile.page.js';

const FN_NOTI_007 = defineCase({
  tcId: 'MDA-FN-NOTI-007',
  name: '[알림] 화면 팔로우 요청 알림의 [확정] 버튼 선택 시 내 [팔로워] 목록에 두 번째 사용자가 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 잠긴 계정인 일반 회원; 두 번째 사용자가 일반 회원에게 보낸 팔로우 요청 알림'],
  held: '보류 — 잠긴 계정 상태를 만드는 API 경로가 가이드 · 앱 조작 맵에 없어 두 번째 사용자의 팔로우가 요청 없이 바로 된다 (해 본 것: 20261206224014927-팔로우요청-알림-잠금없음.json · 20261206224037679-팔로우요청-알림-잠금없음.json · 두 번째 사용자 팔로우 해제 뒤 다시 팔로우 1번 · [알림] 화면에서 팔로우 요청 알림 확인 1번)',
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

const FN_NOTI_008 = defineCase({
  tcId: 'MDA-FN-NOTI-008',
  name: '[알림] 화면 팔로우 요청 알림의 [삭제] 버튼 선택 시 내 [팔로워] 목록에 두 번째 사용자가 표시되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 잠긴 계정인 일반 회원; 두 번째 사용자가 다시 보낸 팔로우 요청 알림'],
  held: '보류 — 잠긴 계정 상태를 만드는 API 경로가 가이드 · 앱 조작 맵에 없어 두 번째 사용자의 팔로우가 요청 없이 바로 된다 (해 본 것: 20261206224014927-팔로우요청-알림-잠금없음.json · 20261206224037679-팔로우요청-알림-잠금없음.json · 두 번째 사용자 팔로우 해제 뒤 다시 팔로우 1번 · [알림] 화면에서 팔로우 요청 알림 확인 1번)',
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-047',
  name: '두 번째 사용자가 보낸 팔로우 요청 알림을 확정하고 다시 온 요청은 삭제한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_NOTI_007, FN_NOTI_008],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 알림 = new 알림화면(driver);
  const 프로필 = new 프로필화면(driver);
  const 목록 = new 팔로우목록화면(driver);
  const 둘째이름 = 사용자명(둘째.아이디);
  const 요청글 = `${둘째이름} 님이 나에게 팔로우 요청을 보냄`;

  const 요청보내기 = async (): Promise<void> => {
    await 팔로우하기(둘째, 사용자명(회원.아이디), false);
    await 팔로우하기(둘째, 사용자명(회원.아이디));
  };
  const 요청알림보기 = async (): Promise<boolean> => {
    await 탭줄로돌아가기(driver);
    await 알림.열고탭줄보이기();
    await 알림.당겨서새로고침();
    await 알림.맨위로굴리기();
    return 굴려서찾았나(driver, 요청글, { 목록: 알림화면.목록, 최대: 10 });
  };
  const 내팔로워에있나 = async (): Promise<boolean> => {
    await 탭줄로돌아가기(driver);
    await 프로필.내프로필열기();
    await 프로필.당겨새로고침();
    await 프로필.팔로워누르기();
    await 목록.떴나();
    return 목록글자있나(driver, `@${둘째이름}`, 'list', 6);
  };

  await test.cleanup('치울 것 없음 — 두 번째 사용자의 팔로우 요청은 케이스가 확정 · 삭제로 처리한다', async () => undefined);

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_NOTI_007, async () => {
    await test.step('팔로우 요청 알림의 [확정] 버튼 선택', async () => {
      await 요청보내기();
      await verify('[알림] 화면에 두 번째 사용자의 팔로우 요청 알림이 표시된다', await 요청알림보기(), true, { blocker: true });
      await (await 글카드요소(driver, 요청글, 'notification_approve', '아래', 알림화면.목록)).click();
      await verify('내 [팔로워] 목록에 두 번째 사용자가 표시된다', await 내팔로워에있나(), true);
    });
  });

  await test.case(FN_NOTI_008, async () => {
    await test.step('팔로우 요청 알림의 [삭제] 버튼 선택', async () => {
      await 요청보내기();
      await verify('[알림] 화면에 두 번째 사용자의 팔로우 요청 알림이 표시된다', await 요청알림보기(), true, { blocker: true });
      await (await 글카드요소(driver, 요청글, 'notification_decline', '아래', 알림화면.목록)).click();
      await verify('내 [팔로워] 목록에 두 번째 사용자가 표시되지 않는다', await 내팔로워에있나(), false);
    });
  });
});
