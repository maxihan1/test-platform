import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 사용자명 } from './helpers/app.helper.js';
import { 홈피드로돌아가기 } from './helpers/signup.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 내글비우기, 팔로우하기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 알림화면 } from './pages/notifications.page.js';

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

export const procedure = defineProcedure({
  procId: 'MDA-TP-109',
  name: '알림 탭 배지를 보고 알림 탭을 연다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_HOME_006],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 홈 = new 홈화면(driver);
  const 알림 = new 알림화면(driver);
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
});
