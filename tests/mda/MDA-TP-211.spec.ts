import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 팔로우요청버튼보이나, 팔로우요청알림글읽기, 팔로우요청알림까지굴리기, 팔로우요청알림누르기 } from './helpers/noti-profile.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 사용자명 } from './helpers/app.helper.js';
import { 계정꺼내기, 팔로우하기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 탭줄로돌아가기 } from './helpers/timeline.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 알림화면 } from './pages/notifications.page.js';
import { 프로필화면 } from './pages/profile.page.js';

const UI_NOTI_025 = defineCase({
  tcId: 'MDA-UI-NOTI-025',
  held: '보류 — 남은 Fail(검증 실패: 팔로우 요청 알림에 "님이 나에게 팔로우 요청을 보냄" 문구가 노출된다)',
  name: '팔로우 요청 알림에 "님이 나에게 팔로우 요청을 보냄" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정이 일반 회원에게 보낸 팔로우 요청 알림'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    requesterId: z.string().describe('프로필 고쳐도 되는 계정 아이디').optional().meta({ secret: true, account: '프로필 고쳐도 되는 계정' }),
    requesterPassword: z.string().describe('프로필 고쳐도 되는 계정 비밀번호').optional().meta({ secret: true, account: '프로필 고쳐도 되는 계정' }),
  }),
  expected: null,
});

const UI_NOTI_026 = defineCase({
  tcId: 'MDA-UI-NOTI-026',
  name: '팔로우 요청을 보낸 계정의 [프로필] 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정이 일반 회원에게 보낸 팔로우 요청 알림'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    requesterId: z.string().describe('프로필 고쳐도 되는 계정 아이디').optional().meta({ secret: true, account: '프로필 고쳐도 되는 계정' }),
    requesterPassword: z.string().describe('프로필 고쳐도 되는 계정 비밀번호').optional().meta({ secret: true, account: '프로필 고쳐도 되는 계정' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-211',
  name: '알림 — 팔로우 요청 알림 줄을 보고 눌러 프로필로 간다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_NOTI_026, UI_NOTI_025],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 요청계정 = 계정꺼내기(params.requesterId, params.requesterPassword);
  const 알림 = new 알림화면(driver);
  const 프로필 = new 프로필화면(driver);
  const 회원이름 = 사용자명(회원.아이디);
  const 요청자 = 사용자명(요청계정.아이디);

  const 요청알림까지 = async (): Promise<boolean> => {
    await 탭줄로돌아가기(driver);
    await 알림.열고탭줄보이기();
    await 알림.맨위로굴리기();
    return 팔로우요청알림까지굴리기(driver, 요청자);
  };

  await test.cleanup('프로필 고쳐도 되는 계정이 보낸 일반 회원 팔로우 요청 취소', async () => {
    await 팔로우하기(요청계정, 회원이름, false);
  });

  await test.step('홈 화면 진입', async () => {
    await 팔로우하기(요청계정, 회원이름);
    await 홈에들어가기(driver);
    await verify('일반 회원 로그인 상태', await new 홈화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(UI_NOTI_026, async () => {
    await test.step('팔로우 요청 알림 선택', async () => {
      const 찾음 = await 요청알림까지();
      await verify('프로필 고쳐도 되는 계정이 일반 회원에게 보낸 팔로우 요청 알림', 찾음, true, { blocker: true });
      await 팔로우요청알림누르기(driver, 요청자);
      await 프로필.떴나();
      await verify('팔로우 요청을 보낸 계정의 [프로필] 화면으로 이동한다', (await 프로필.계정이름읽기()).startsWith(`@${요청자}`), true);
    });
  });

  await test.case(UI_NOTI_025, async () => {
    await test.step('[알림] 화면의 팔로우 요청 알림까지 스크롤', async () => {
      const 찾음 = await 요청알림까지();
      await verify('프로필 고쳐도 되는 계정이 일반 회원에게 보낸 팔로우 요청 알림', 찾음, true, { blocker: true });
      await verify('팔로우 요청 알림에 "님이 나에게 팔로우 요청을 보냄" 문구가 노출된다', (await 팔로우요청알림글읽기(driver, 요청자)).includes('님이 나에게 팔로우 요청을 보냄'), true);
      await verify('팔로우 요청 알림에 [확정] 버튼이 노출된다', await 팔로우요청버튼보이나(driver, 요청자, '확정'), true);
      await verify('팔로우 요청 알림에 [삭제] 버튼이 노출된다', await 팔로우요청버튼보이나(driver, 요청자, '삭제'), true);
    });
  });
});
