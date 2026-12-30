import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 끌며보일때까지, 목록안글자포함, 사용자명, 앱id } from './helpers/app.helper.js';
import { 탭줄로돌아가기 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글반응하기, 글올리기, 내글비우기, 팔로우하기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 알림화면 } from './pages/notifications.page.js';
import { 프로필화면 } from './pages/profile.page.js';
import { 글상세화면 } from './pages/status-detail.page.js';

const UI_NOTI_001 = defineCase({
  tcId: 'MDA-UI-NOTI-001',
  name: '[모든 것] 탭이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [알림] 탭 마지막 선택 [모든 것]'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

const UI_NOTI_002 = defineCase({
  tcId: 'MDA-UI-NOTI-002',
  name: '"필터링된 알림" 줄이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 filt_hong 과 spam_shop 의 걸러진 알림 요청'],
  params: z.object({}),
  expected: null,
});

const UI_NOTI_011 = defineCase({
  tcId: 'MDA-UI-NOTI-011',
  name: '부스트한 글 상세 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자가 일반 회원 글을 부스트한 알림 1건', '일반 회원 로그인 상태; 두 번째 사용자가 일반 회원 글에 좋아요한 알림 1건'],
  params: z.object({}),
  expected: null,
});

const UI_NOTI_005 = defineCase({
  tcId: 'MDA-UI-NOTI-005',
  name: '두 번째 사용자 [프로필] 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자가 일반 회원을 팔로우한 알림 1건'],
  params: z.object({}),
  expected: null,
});

const FN_NOTI_001 = defineCase({
  tcId: 'MDA-FN-NOTI-001',
  name: '[알림] 화면 [멘션] 탭 선택 시 [멘션] 탭에 멘션 알림이 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자의 멘션 알림 1건; 두 번째 사용자의 좋아요 알림 1건'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-045',
  name: '알림 탭에서 탭과 필터링된 알림 줄을 보고 알림을 눌러 이동한 뒤 멘션 탭을 거쳐 읽음 처리한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_NOTI_001, UI_NOTI_002, UI_NOTI_011, UI_NOTI_005, FN_NOTI_001],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 알림 = new 알림화면(driver);
  const 상세 = new 글상세화면(driver);
  const 나 = `@${사용자명(회원.아이디)}`;
  const 멘션글 = 'QA MDA-TP-045 공개 멘션';
  const 답글 = 'QA MDA-TP-045 공개 답글';
  const 개인멘션 = 'QA MDA-TP-045 개인 멘션';
  const 개인답글 = 'QA MDA-TP-045 개인 답글';
  const 부스트받을글 = 'QA MDA-TP-045 부스트받음';
  const 좋아요받을글 = 'QA MDA-TP-045 좋아요받음';
  const 팔로우알림 = `${사용자명(둘째.아이디)} 님이 나를 팔로우했습니다`;

  const 알림열기 = async (): Promise<void> => {
    await 탭줄로돌아가기(driver);
    await 알림.열고탭줄보이기();
  };
  const 알림까지끌기 = async (글자: string): Promise<void> => {
    await 알림.맨위로굴리기();
    await 알림.당겨서새로고침();
    await 끌며보일때까지(driver, 앱id('list'), 목록안글자포함(글자), '위', 15);
  };

  await test.cleanup('일반 회원 · 두 번째 사용자가 올린 QA MDA-TP-045 글 삭제와 두 번째 사용자의 일반 회원 팔로우 복원', async () => {
    await 팔로우하기(둘째, 사용자명(회원.아이디));
    await 내글비우기(둘째, 'QA MDA-TP-045');
    await 내글비우기(회원, 'QA MDA-TP-045');
  });

  await test.step('홈 화면 진입', async () => {
    const 내글 = await 글올리기(회원, 'QA MDA-TP-045 내 글');
    const 부스트번호 = await 글올리기(회원, 부스트받을글);
    const 좋아요번호 = await 글올리기(회원, 좋아요받을글);
    await 글올리기(둘째, `${나} ${멘션글}`);
    await 글올리기(둘째, `${나} ${답글}`, { 답글대상: 내글 });
    await 글올리기(둘째, `${나} ${개인멘션}`, { 공개범위: 'direct' });
    await 글올리기(둘째, `${나} ${개인답글}`, { 공개범위: 'direct', 답글대상: 내글 });
    await 글반응하기(둘째, 부스트번호, '부스트');
    await 글반응하기(둘째, 좋아요번호, '좋아요');
    await 홈에들어가기(driver);
  });

  await test.case(UI_NOTI_001, async () => {
    await test.step('[알림] 탭 선택', async () => {
      await 알림열기();
      await verify('[알림] 화면이 노출된다', await 알림.떴나(), true, { blocker: true });
      await verify('[모든 것] 탭이 노출된다', await 알림.탭보이나('모든 것'), true);
      await verify('[멘션] 탭이 노출된다', await 알림.탭보이나('멘션'), true);
      await verify('[모든 것] 탭이 선택 상태로 표시된다', await 알림.탭선택됐나('모든 것'), true);
    });
  });

  await test.case(UI_NOTI_002, async () => {
    await test.step('[알림] 화면 맨 위로 스크롤', async () => {
      await 알림열기();
      await verify('[알림] 화면이 노출된다', await 알림.떴나(), true, { blocker: true });
      await 알림.맨위로굴리기();
      await verify('"필터링된 알림" 줄이 노출된다', await 알림.필터링줄제목읽기(), '필터링된 알림');
      await verify('"n 명의 알 수도 있는 사람" 부제가 노출된다', /^\d+ 명의 알 수도 있는 사람$/.test(await 알림.필터링줄부제읽기()), true);
    });
  });

  await test.case(UI_NOTI_011, async () => {
    await test.step('부스트 알림 선택', async () => {
      await 알림열기();
      await verify('[알림] 화면이 노출된다', await 알림.떴나(), true, { blocker: true });
      await 알림까지끌기(부스트받을글);
      await 알림.알림줄누르기(부스트받을글);
      await verify('부스트한 글 상세 화면으로 이동한다', await 상세.떴나(), true);
    });
    await test.step('좋아요 알림 선택', async () => {
      await 알림열기();
      await 알림까지끌기(좋아요받을글);
      await 알림.알림줄누르기(좋아요받을글);
      await verify('좋아요한 글 상세 화면으로 이동한다', await 상세.떴나(), true);
    });
  });

  await test.case(UI_NOTI_005, async () => {
    await test.step('두 번째 사용자가 일반 회원을 팔로우', async () => {
      await 팔로우하기(둘째, 사용자명(회원.아이디), false);
      await 팔로우하기(둘째, 사용자명(회원.아이디));
    });
    await test.step('팔로우 알림 선택', async () => {
      await 알림열기();
      await verify('[알림] 화면이 노출된다', await 알림.떴나(), true, { blocker: true });
      await 알림.맨위로굴리기();
      await 알림.알림뜰때까지(팔로우알림);
      await 알림.알림줄누르기(팔로우알림);
      await verify('두 번째 사용자 [프로필] 화면으로 이동한다', await new 프로필화면(driver).떴나(), true);
    });
  });

  await test.case(FN_NOTI_001, async () => {
    await test.step('[멘션] 탭 선택', async () => {
      await 알림열기();
      await verify('[알림] 화면이 노출된다', await 알림.떴나(), true, { blocker: true });
      await 알림.탭누르기('멘션');
      await verify('[멘션] 탭에 멘션 알림이 표시된다', await 알림.알림뜰때까지(멘션글), true);
      await verify('[멘션] 탭에 좋아요 알림이 표시되지 않는다', await 알림.알림뜰때까지(좋아요받을글, 3), false);
      await 알림.탭누르기('모든 것');
    });
  });
});
