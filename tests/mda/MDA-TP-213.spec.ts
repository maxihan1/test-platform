import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 될때까지 } from '@platform/kit/parts';
import { z } from 'zod';

import { 사용자명 } from './helpers/app.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글올리기, 내글비우기, 차단하기 } from './helpers/mastodon-api.helper.js';
import { type 알림정책, 알림읽음위치저장, 알림정책읽기, 읽음위치읽기 } from './helpers/prep-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 탭줄로돌아가기 } from './helpers/timeline.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 알림요청화면 } from './pages/notification-requests.page.js';
import { 알림화면 } from './pages/notifications.page.js';

const FN_NOTI_030 = defineCase({
  tcId: 'MDA-FN-NOTI-030',
  name: '[필터링된 알림] 화면 걸러진 알림 요청 행의 해제(X) 버튼 선택 시 "로부터의 알림이 해제되었습니다." 스낵바가 노출된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정이 일반 회원에게 보낸 개인 멘션이 걸러진 알림 요청으로 와 있음'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    senderId: z.string().describe('프로필 고쳐도 되는 계정 아이디').optional().meta({ secret: true, account: '프로필 고쳐도 되는 계정' }),
    senderPassword: z.string().describe('프로필 고쳐도 되는 계정 비밀번호').optional().meta({ secret: true, account: '프로필 고쳐도 되는 계정' }),
  }),
  expected: null,
});

const FN_NOTI_031 = defineCase({
  tcId: 'MDA-FN-NOTI-031',
  name: '[알림] 화면 맨 위로 스크롤 후 [모두 읽은 상태로 표시] 선택 시 서버 알림 마커의 읽은 위치가 맨 위 알림으로 변경된다',
  platforms: ['android'],
  precondition: ['두 번째 사용자가 만든 안 읽은 알림 1건 이상'],
  params: z.object({
    secondId: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    secondPassword: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-213',
  name: '알림 — 걸러진 알림 요청을 해제한 뒤 모두 읽음으로 표시한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_NOTI_030, FN_NOTI_031],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 보낸이 = 계정꺼내기(params.senderId, params.senderPassword);
  const 알림 = new 알림화면(driver);
  const 요청 = new 알림요청화면(driver);
  const 요청자 = 사용자명(보낸이.아이디);
  const 표시 = 'QA MDA-TP-213';

  const 알림열기 = async (): Promise<void> => {
    await 탭줄로돌아가기(driver);
    await 알림.열고탭줄보이기();
  };

  const 요청줄보일때까지 = (): Promise<boolean> =>
    될때까지(
      driver,
      async () => {
        if (await 요청.칸보이나(요청자, '해제')) return true;
        await 요청.뒤로누르기();
        await 알림.필터링줄누르기();
        return false;
      },
      45_000,
    );

  const 걸러진요청수 = (정책: 알림정책): number => {
    const 요약 = 'summary' in 정책 && typeof 정책.summary === 'object' && 정책.summary !== null && 'pending_requests_count' in 정책.summary ? 정책.summary.pending_requests_count : undefined;
    return typeof 요약 === 'number' ? 요약 : Number.NaN;
  };

  let 처음알림읽음 = '';
  let 두번째: ReturnType<typeof 계정꺼내기> | undefined;

  await test.cleanup('프로필 고쳐도 되는 계정 · 두 번째 사용자가 보낸 QA MDA-TP-213 멘션 삭제, 알림 읽음 위치 복원', async () => {
    await 내글비우기(보낸이, 표시);
    if (두번째 !== undefined) await 내글비우기(두번째, 표시);
    if (처음알림읽음 !== '') await 알림읽음위치저장(회원, 처음알림읽음);
  });

  await test.step('일반 회원이 프로필 고쳐도 되는 계정을 차단했다가 풀어 알림 허용 기록 삭제 후 홈 화면 진입', async () => {
    await 차단하기(회원, 사용자명(보낸이.아이디));
    await 차단하기(회원, 사용자명(보낸이.아이디), false);
    await 홈에들어가기(driver);
    await 글올리기(보낸이, `@${사용자명(회원.아이디)} ${표시} 걸러진 알림 요청`, { 공개범위: 'direct' });
    await verify('일반 회원 로그인 상태', await new 홈화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(FN_NOTI_030, async () => {
    await test.step('[필터링된 알림] 화면 진입', async () => {
      await 알림열기();
      await 알림.맨위로굴리기();
      await 알림.필터링줄누르기();
      await verify('[필터링된 알림] 화면이 노출된다', await 요청.떴나(), true, { blocker: true });
      await verify('프로필 고쳐도 되는 계정이 일반 회원에게 보낸 개인 멘션이 걸러진 알림 요청으로 와 있음', await 요청줄보일때까지(), true, { blocker: true });
    });
    await test.step('걸러진 알림 요청 행의 해제(X) 버튼 선택', async () => {
      const 처음요청수 = 걸러진요청수(await 알림정책읽기(회원));
      const 스낵바 = await 요청.해제누르고떠있는글읽기(요청자, '로부터의 알림이 해제되었습니다.');
      const 요청줄어듦 = await 될때까지(driver, async () => 걸러진요청수(await 알림정책읽기(회원)) < 처음요청수, 10_000);
      await verify('서버의 걸러진 알림 요청 수가 줄어든다', 요청줄어듦, true);
      if (스낵바 === '') await verify.unread('"로부터의 알림이 해제되었습니다." 스낵바가 노출된다', '해제 직후 뜬 스낵바가 금방 사라져 글을 못 읽었다');
      else await verify('"로부터의 알림이 해제되었습니다." 스낵바가 노출된다', 스낵바.includes('로부터의 알림이 해제되었습니다.'), true);
    });
  });

  await test.case(FN_NOTI_031, async ({ params: 입력 }) => {
    await test.step('[알림] 화면 맨 위로 스크롤 후 [모두 읽은 상태로 표시] 선택', async () => {
      두번째 = 계정꺼내기(입력.secondId, 입력.secondPassword);
      처음알림읽음 = (await 읽음위치읽기(회원)).알림;
      await 글올리기(두번째, `@${사용자명(회원.아이디)} ${표시} 안 읽은 알림`);
      await 알림열기();
      await verify('[알림] 화면이 노출된다', await 알림.떴나(), true, { blocker: true });
      const 맨위알림 = await 될때까지(
        driver,
        async () => {
          await 알림.맨위로굴리기();
          await 알림.당겨서새로고침();
          return (await 알림.보이는알림글모두()).some((글) => 글.includes(`${표시} 안 읽은 알림`));
        },
        45_000,
      );
      await verify('두 번째 사용자가 만든 안 읽은 알림 1건 이상', 맨위알림, true, { blocker: true });
      await 알림.모두읽음누르기();
      const 바뀐읽음 = await 될때까지(driver, async () => (await 읽음위치읽기(회원)).알림 !== 처음알림읽음, 20_000);
      const 지금읽음 = (await 읽음위치읽기(회원)).알림;
      await verify.note('서버 알림 읽음 위치', `${처음알림읽음 || '없음'} → ${지금읽음 || '없음'}`);
      await verify('서버 알림 마커의 읽은 위치가 맨 위 알림으로 변경된다', 바뀐읽음 && 지금읽음 !== '' && BigInt(지금읽음) > BigInt(처음알림읽음 || '0'), true);
    });
  });
});
