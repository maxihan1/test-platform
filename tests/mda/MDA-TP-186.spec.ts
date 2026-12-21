import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 될때까지, 요소안에서밀기 } from '@platform/kit/parts';
import { z } from 'zod';

import { 사용자명, 앱id } from './helpers/app.helper.js';
import { 탭줄로돌아가기 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글올리기, 내글비우기, 차단하기, 팔로우하기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 알림요청화면 } from './pages/notification-requests.page.js';
import { 알림화면 } from './pages/notifications.page.js';

const FN_NOTI_019 = defineCase({
  tcId: 'MDA-FN-NOTI-019',
  name: '[알림 요청] 화면 알림 100건인 요청 행까지 스크롤 시 요청 행 개수 배지가 "99+"로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 프로필 고쳐도 되는 계정이 보낸 걸러진 알림 100건'],
  techniques: ['경계값 분석'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    editId: z.string().describe('프로필 고쳐도 되는 계정 아이디').optional().meta({ secret: true, account: '프로필 고쳐도 되는 계정' }),
    editPassword: z.string().describe('프로필 고쳐도 되는 계정 비밀번호').optional().meta({ secret: true, account: '프로필 고쳐도 되는 계정' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-186',
  name: '프로필 고쳐도 되는 계정의 걸러진 알림 100건이 쌓인 요청 행의 개수 배지를 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_NOTI_019],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 보낸이 = 계정꺼내기(params.editId, params.editPassword);
  const 보낸이이름 = 사용자명(보낸이.아이디);
  const 보낸이줄 = `@${보낸이이름}`;
  const 걸러질글 = 'QA MDA-TP-186 걸러짐';
  const 알림 = new 알림화면(driver);
  const 요청 = new 알림요청화면(driver);

  const 요청열기 = async (): Promise<void> => {
    await 탭줄로돌아가기(driver);
    await 알림.열고탭줄보이기();
    await 알림.맨위로굴리기();
    await 알림.필터링줄누르기();
  };
  const 걸러질글비우기 = async (): Promise<void> => {
    for (let 번 = 0; 번 < 5; 번 += 1) if ((await 내글비우기(보낸이, 걸러질글)) === 0) return;
  };
  const 걸러질멘션보내기 = async (개수: number): Promise<void> => {
    for (let 번 = 1; 번 <= 개수; 번 += 1) await 글올리기(보낸이, `@${사용자명(회원.아이디)} ${걸러질글} ${String(번)}`, { 공개범위: 'direct' });
  };
  const 배지될때까지 = async (기대: string): Promise<boolean> =>
    될때까지(
      driver,
      async () => {
        if ((await 요청.칸보이나(보낸이줄, '배지')) && (await 요청.칸글읽기(보낸이줄, '배지')) === 기대) return true;
        await 요소안에서밀기(driver, 앱id('list'), '아래');
        return false;
      },
      45_000,
    );

  await test.cleanup('프로필 고쳐도 되는 계정이 보낸 QA MDA-TP-186 개인 멘션 삭제', async () => {
    await 걸러질글비우기();
  });

  await test.step('일반 회원이 프로필 고쳐도 되는 계정을 차단했다가 풀어 알림 허용 기록 삭제 후 홈 화면 진입', async () => {
    await 차단하기(회원, 보낸이이름);
    await 차단하기(회원, 보낸이이름, false);
    await 홈에들어가기(driver);
  });

  await test.case(FN_NOTI_019, async () => {
    await test.step('알림 100건인 요청 행까지 스크롤', async () => {
      await 팔로우하기(회원, 보낸이이름, false);
      await 걸러질글비우기();
      await 걸러질멘션보내기(100);
      await 요청열기();
      await 배지될때까지('99+');
      await verify('[알림 요청] 화면에 프로필 고쳐도 되는 계정 요청 행이 표시된다', await 요청.칸보이나(보낸이줄, '배지'), true, { blocker: true });
      await verify('요청 행 개수 배지가 "99+"로 표시된다', await 요청.칸글읽기(보낸이줄, '배지'), '99+');
    });
  });
});
