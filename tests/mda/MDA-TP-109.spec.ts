import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 될때까지 } from '@platform/kit/parts';
import { z } from 'zod';

import { 사용자명 } from './helpers/app.helper.js';
import { 홈피드로돌아가기 } from './helpers/signup.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글올리기, 내글비우기, 팔로우하기 } from './helpers/mastodon-api.helper.js';
import { 알림창닫기, 푸시뜰때까지 } from './helpers/push.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 알림화면 } from './pages/notifications.page.js';

const FN_HOME_007 = defineCase({
  tcId: 'MDA-FN-HOME-007',
  name: '[홈] 화면 두 번째 사용자가 일반 회원을 멘션한 글 1건 게시 후 [홈] 새로고침 시 [알림] 탭 배지에 "1" 이 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [홈] 화면; 안 읽은 알림 0건'],
  held: '보류 — 디바이스 실행 내내 Fail([알림] 탭 배지에 "1" 이 표시된다) (해 본 것: 20261206095904040-홈-배지-글상세.json · 알림 연 뒤 홈 새로고침해 배지 보기 2번(멘션 글 없이) · daily_woo 글 눌러 상세 열기 1번 · 상세 당겨 새로고침 1번(새 답글 없이))',
  techniques: ['경계값 분석'],
  params: z.object({
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

const FN_HOME_006 = defineCase({
  tcId: 'MDA-FN-HOME-006',
  name: '[홈] 화면 알림을 모두 읽은 뒤 [홈] 화면 진입 시 [알림] 탭 배지가 노출되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [홈] 화면; 안 읽은 알림 0건'],
  techniques: ['경계값 분석'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

const FN_TAB_004 = defineCase({
  tcId: 'MDA-FN-TAB-004',
  name: '[홈] 화면 [홈] 화면 당겨서 새로고침 시 [알림] 탭 배지에 "2" 가 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [홈] 화면; 두 번째 사용자가 일반 회원을 멘션한 글 2건; 안 읽은 알림 2건'],
  held: '보류 — 디바이스 실행 내내 Fail([알림] 탭 배지에 "2" 가 표시된다) (해 본 것: 20261206095904040-홈-배지-글상세.json · 알림 연 뒤 홈 새로고침해 배지 보기 2번(멘션 글 없이) · daily_woo 글 눌러 상세 열기 1번 · 상세 당겨 새로고침 1번(새 답글 없이))',
  params: z.object({}),
  expected: null,
});

const FN_HOME_008 = defineCase({
  tcId: 'MDA-FN-HOME-008',
  name: '[알림] 화면 푸시가 있는 채 하단 [알림] 탭 선택 시 상태 표시줄의 Mastodon 푸시가 노출되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [홈] 화면; 상태 표시줄에 Mastodon 푸시 1건'],
  held: '보류 — 푸시 알림이 오지 않음 — 두 번째 사용자가 개인 멘션을 게시해도 알림창에 Mastodon 푸시가 없다 (해 본 것: 20261205080841549-푸시-멘션-알림창.json · 두 번째 사용자 멘션 2번 · 알림창 2번)',
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-109',
  name: '알림 탭 배지를 보고 알림 탭을 연다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_HOME_006, FN_HOME_007, FN_TAB_004, FN_HOME_008],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 멘션 = `@${사용자명(회원.아이디)}`;
  const 홈 = new 홈화면(driver);
  const 알림 = new 알림화면(driver);
  const 배지기다리기 = async (기대: string): Promise<string> => {
    let 배지 = '';
    await 될때까지(
      driver,
      async () => {
        배지 = await 홈.알림배지읽기(2_000);
        return 배지 === 기대;
      },
      20_000,
    );
    return 배지;
  };
  const 알림모두읽기 = async (): Promise<void> => {
    await 홈피드로돌아가기(driver);
    await 알림.열고탭줄보이기();
    await 알림.모두읽음누르기();
    await 홈피드로돌아가기(driver);
  };

  await test.cleanup('두 번째 사용자가 올린 멘션 글 삭제', async () => {
    await 내글비우기(둘째, 'QA MDA-TP-109');
  });

  await test.step('홈 화면 진입', async () => {
    await 팔로우하기(회원, 사용자명(둘째.아이디));
    await 홈에들어가기(driver);
  });

  await test.case(FN_HOME_006, async () => {
    await test.step('알림을 모두 읽은 뒤 [홈] 화면 진입', async () => {
      await 홈피드로돌아가기(driver);
      await verify('[홈] 화면 글쓰기 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
      await 알림모두읽기();
      await verify('[알림] 탭 배지가 노출되지 않는다', (await 홈.알림배지읽기(3_000)) !== '', false);
    });
  });

  await test.case(FN_HOME_007, async () => {
    await test.step('알림 모두 읽음 처리 후 [홈] 화면 진입', async () => {
      await 알림모두읽기();
      await verify('[홈] 화면 글쓰기 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
    });
    await test.step('두 번째 사용자가 일반 회원을 멘션한 글 1건 게시 후 [홈] 새로고침', async () => {
      await 글올리기(둘째, `${멘션} QA 멘션 하나 QA MDA-TP-109`);
      await 홈.당겨서새로고침();
      await verify('[알림] 탭 배지에 "1" 이 표시된다', await 배지기다리기('1'), '1');
    });
  });

  await test.case(FN_TAB_004, async () => {
    await test.step('두 번째 사용자가 일반 회원을 멘션한 글 2건 게시', async () => {
      await 알림모두읽기();
      await 글올리기(둘째, `${멘션} QA 멘션 첫째 QA MDA-TP-109`);
      await 글올리기(둘째, `${멘션} QA 멘션 둘째 QA MDA-TP-109`);
      await verify('[홈] 화면 글쓰기 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
    });
    await test.step('[홈] 화면 당겨서 새로고침', async () => {
      await 홈.당겨서새로고침();
      await verify('[알림] 탭 배지에 "2" 가 표시된다', await 배지기다리기('2'), '2');
    });
  });

  await test.case(FN_HOME_008, async () => {
    await test.step('두 번째 사용자 멘션으로 Mastodon 푸시 받기', async () => {
      await 홈피드로돌아가기(driver);
      await 글올리기(둘째, `${멘션} QA 푸시 멘션 QA MDA-TP-109`);
      const 푸시왔나 = await 푸시뜰때까지(driver, 'QA 푸시 멘션', 30_000);
      await 알림창닫기(driver);
      await verify('상태 표시줄에 Mastodon 푸시가 1건 표시된다', 푸시왔나, true, { blocker: true });
    });
    await test.step('푸시가 있는 채 하단 [알림] 탭 선택', async () => {
      await 알림.열기();
      await verify('[알림] 화면이 노출된다', await 알림.떴나(), true);
      const 남았나 = await 푸시뜰때까지(driver, 'QA 푸시 멘션', 5_000);
      await 알림창닫기(driver);
      await verify('상태 표시줄의 Mastodon 푸시가 노출되지 않는다', 남았나, false);
    });
  });
});
