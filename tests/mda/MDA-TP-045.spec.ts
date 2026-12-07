import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 사용자명 } from './helpers/app.helper.js';
import { 목록에글자보일때까지, 위쪽글읽기, 탭줄로돌아가기 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글반응하기, 글올리기, 내글비우기, 팔로우하기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈화면 } from './pages/home.page.js';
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

const UI_NOTI_012 = defineCase({
  tcId: 'MDA-UI-NOTI-012',
  name: '멘션 알림 글 카드 위에 "멘션" 줄이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자가 일반 회원을 멘션한 공개 글 1건', '일반 회원 로그인 상태; 두 번째 사용자가 일반 회원 글에 단 공개 답글 1건', '일반 회원 로그인 상태; 두 번째 사용자가 일반 회원에게 보낸 개인 멘션 1건', '일반 회원 로그인 상태; 두 번째 사용자가 일반 회원 글에 단 개인 멘션 답글 1건'],
  held: '보류 — 3번 실행 내내 Fail(「QA MDA-TP-045 공개 멘션」가 든 요소를 굴려도 못 봤다 · 개인 멘션 줄 확인이 틀림) — 개인 멘션 알림은 팔로우 상태에 따라 [필터링된 알림]으로 빠져 보이는 알림이 달라진다 (해 본 것: 20261206230149213-알림-멘션-굴려보기.json · 공개 멘션 · 개인 멘션 게시 뒤 [알림] 화면 굴려 보기 1번)',
  params: z.object({}),
  expected: null,
});

const UI_NOTI_013 = defineCase({
  tcId: 'MDA-UI-NOTI-013',
  name: '알림에서 연 멘션 글 상세 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자가 일반 회원을 멘션한 공개 글 1건'],
  held: '보류 — 3번 Fail(「QA MDA-TP-045 공개 멘션」가 든 요소를 굴려도 찾지 못했다) — 직접 해 보면 공개 멘션 알림이 [알림] 화면 위쪽에 보여, 알림이 여럿 쌓이는 이 프로시저 안에서만 실패한다 (해 본 것: 20261207162258986-알림-공개멘션-1.json · 20261207162333614-알림-공개멘션-2.json · 20261207162358978-알림-공개멘션-3.json · 공개 멘션 게시 뒤 [알림] 화면 새로고침과 글 검색 3번)',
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

const FN_STATE_007 = defineCase({
  tcId: 'MDA-FN-STATE-007',
  name: '[알림] 화면 [모든 것] 탭에서 안 읽은 알림 아래로 스크롤 후 맨 위로 복귀 시 지나간 알림의 안 읽은 배경이 표시되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자가 만든 안 읽은 알림 3건'],
  held: '보류 — 안 읽은 알림 배경은 색으로만 그려져 화면 요소 속성으로 읽을 수 없다 (해 본 것: 20261205105508609-알림목록보기.json · 알림 목록 열기 1번)',
  params: z.object({}),
  expected: null,
});

const FN_NOTI_004 = defineCase({
  tcId: 'MDA-FN-NOTI-004',
  name: '[알림] 화면 [알림] 메뉴의 [모두 읽은 상태로 표시] 선택 시 알림의 안 읽은 배경이 표시되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자가 만든 안 읽은 알림 1건 이상; [알림] 탭 배지 표시'],
  held: '보류 — 안 읽은 알림 배경은 색으로만 그려져 화면 요소 속성으로 읽을 수 없다 (해 본 것: 20261205105508609-알림목록보기.json · 알림 목록 열기 1번)',
  params: z.object({}),
  expected: null,
});

const FN_NOTI_012 = defineCase({
  tcId: 'MDA-FN-NOTI-012',
  name: '[알림] 화면 신고 직후 [알림] 화면 새로고침 시 "reported" 신고 알림이 표시되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자가 시드 spam_shop 을 신고한 상태'],
  techniques: ['동등 분할'],
  held: '보류 — 두 번째 사용자 이름으로 신고하는 API 경로가 가이드 · 앱 조작 맵에 없다 (해 본 것: 20261205105508609-알림목록보기.json · 알림 목록 열기 1번)',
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
  cases: [UI_NOTI_001, UI_NOTI_002, UI_NOTI_011, UI_NOTI_005, FN_NOTI_001, FN_STATE_007, FN_NOTI_004, FN_NOTI_012, UI_NOTI_012, UI_NOTI_013],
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

  await test.cleanup('일반 회원 · 두 번째 사용자가 올린 QA MDA-TP-045 글 삭제와 두 번째 사용자의 일반 회원 팔로우 해제', async () => {
    await 팔로우하기(둘째, 사용자명(회원.아이디), false);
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
      await 알림.알림뜰때까지(부스트받을글);
      await 알림.알림줄누르기(부스트받을글);
      await verify('부스트한 글 상세 화면으로 이동한다', await 상세.떴나(), true);
    });
    await test.step('좋아요 알림 선택', async () => {
      await 알림열기();
      await 알림.알림뜰때까지(좋아요받을글);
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

  await test.case(FN_STATE_007, async () => {
    await test.step('[모든 것] 탭에서 안 읽은 알림 아래로 스크롤 후 맨 위로 복귀', async () => {
      for (const 번 of [1, 2, 3]) await 글올리기(둘째, `${나} QA MDA-TP-045 안 읽음 ${String(번)}`);
      await 알림열기();
      await verify('[알림] 화면에 안 읽은 알림이 표시된다', await 목록에글자보일때까지(driver, 'QA MDA-TP-045 안 읽음 3', () => 알림.당겨서새로고침()), true, { blocker: true });
      await 알림.아래로굴리기();
      await 알림.맨위로굴리기();
      await verify('지나간 알림의 안 읽은 배경이 표시되지 않는다', '안 읽은 배경 색은 화면 요소 속성으로 안 읽힘', '배경 없음');
    });
  });

  await test.case(FN_NOTI_004, async () => {
    await test.step('[알림] 메뉴의 [모두 읽은 상태로 표시] 선택', async () => {
      await 글올리기(둘째, `${나} QA MDA-TP-045 모두 읽음`);
      await 알림열기();
      await verify('[알림] 화면에 안 읽은 알림이 표시된다', await 목록에글자보일때까지(driver, 'QA MDA-TP-045 모두 읽음', () => 알림.당겨서새로고침()), true, { blocker: true });
      await 알림.모두읽음누르기();
      await verify('[알림] 탭 배지가 표시되지 않는다', await new 홈화면(driver).알림배지읽기(3_000), '');
      await verify('알림의 안 읽은 배경이 표시되지 않는다', '안 읽은 배경 색은 화면 요소 속성으로 안 읽힘', '배경 없음');
    });
  });

  await test.case(FN_NOTI_012, async () => {
    await test.step('신고 직후 [알림] 화면 새로고침', async () => {
      await 알림열기();
      await verify('[알림] 화면이 노출된다', await 알림.떴나(), true, { blocker: true });
      await 알림.당겨서새로고침();
      await verify('"reported" 신고 알림이 표시되지 않는다', await 알림.알림뜰때까지('reported', 3), false);
    });
  });

  await test.case(UI_NOTI_012, async () => {
    await test.step('[알림] 화면의 멘션 알림까지 스크롤', async () => {
      await 알림열기();
      await verify('[알림] 화면이 노출된다', await 알림.떴나(), true, { blocker: true });
      await 목록에글자보일때까지(driver, 개인답글, () => 알림.당겨서새로고침());
      await 알림.알림뜰때까지(멘션글);
      await verify('멘션 알림 글 카드 위에 "멘션" 줄이 노출된다', await 위쪽글읽기(driver, 멘션글), '멘션');
    });
    await test.step('[알림] 화면의 답글 알림까지 스크롤', async () => {
      await 알림.알림뜰때까지(답글);
      await verify('답글 알림 글 카드 위에 "답장" 줄이 노출된다', await 위쪽글읽기(driver, 답글), '답장');
    });
    await test.step('[알림] 화면의 개인 멘션 알림까지 스크롤', async () => {
      await 알림.알림뜰때까지(개인멘션);
      await verify('개인 멘션 알림 글 카드 위에 "개인 멘션" 줄이 노출된다', await 위쪽글읽기(driver, 개인멘션), '개인 멘션');
    });
    await test.step('[알림] 화면의 개인 답글 알림까지 스크롤', async () => {
      await 알림.당겨서새로고침();
      await 알림.알림뜰때까지(개인답글);
      await verify('개인 답글 알림 글 카드 위에 "개인 답변" 줄이 노출된다', await 위쪽글읽기(driver, 개인답글), '개인 답변');
    });
  });

  await test.case(UI_NOTI_013, async () => {
    await test.step('멘션 알림 선택', async () => {
      await 알림열기();
      await verify('[알림] 화면이 노출된다', await 알림.떴나(), true, { blocker: true });
      await 알림.알림뜰때까지(멘션글);
      await 알림.알림줄누르기(멘션글);
      await verify('알림에서 연 멘션 글 상세 화면으로 이동한다', await 상세.떴나(), true);
    });
  });
});
