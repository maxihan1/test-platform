import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 사용자명 } from './helpers/app.helper.js';
import { 인용글게시 } from './helpers/poll.helper.js';
import { 목록에글자보일때까지, 사람프로필로, 설명아래요소, 설명요소다보이게, 위쪽글읽기, 탭줄로돌아가기 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글반응하기, 글올리기, 내글비우기, 팔로우하기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 알림화면 } from './pages/notifications.page.js';
import { 프로필화면 } from './pages/profile.page.js';
import { 글상세화면 } from './pages/status-detail.page.js';

const UI_NOTI_007 = defineCase({
  tcId: 'MDA-UI-NOTI-007',
  name: 'req_yoon [프로필] 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 req_yoon 의 팔로우 요청 알림'],
  held: '보류 — 디바이스 실행 내내 Fail(req_yoon [프로필] 화면으로 이동한다) (해 본 것: 20261206100413091-알림-팔로우요청-QR.json · 팔로우 요청 알림 보고 아바타 누르기 1번 · req_yoon 팔로우 버튼 누르기 1번(두 번째 사용자 대신) · QR 코드 스캔 누르기 1번)',
  params: z.object({
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
    editId: z.string().describe('프로필 고쳐도 되는 계정 아이디').optional().meta({ secret: true, account: '프로필 고쳐도 되는 계정' }),
    editPassword: z.string().describe('프로필 고쳐도 되는 계정 비밀번호').optional().meta({ secret: true, account: '프로필 고쳐도 되는 계정' }),
  }),
  expected: null,
});

const UI_NOTI_004 = defineCase({
  tcId: 'MDA-UI-NOTI-004',
  name: '팔로우 알림에 "님이 나를 팔로우했습니다" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자가 일반 회원을 팔로우한 알림 1건'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
    editId: z.string().describe('프로필 고쳐도 되는 계정 아이디').optional().meta({ secret: true, account: '프로필 고쳐도 되는 계정' }),
    editPassword: z.string().describe('프로필 고쳐도 되는 계정 비밀번호').optional().meta({ secret: true, account: '프로필 고쳐도 되는 계정' }),
  }),
  expected: null,
});

const UI_NOTI_006 = defineCase({
  tcId: 'MDA-UI-NOTI-006',
  name: '팔로우 요청 알림에 "님이 나에게 팔로우 요청을 보냄" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 req_yoon 의 팔로우 요청 알림'],
  held: '보류 — 디바이스 실행 내내 Fail(팔로우 요청 알림에 "님이 나에게 팔로우 요청을 보냄" 문구가 노출된다) (해 본 것: 20261206100413091-알림-팔로우요청-QR.json · 팔로우 요청 알림 보고 아바타 누르기 1번 · req_yoon 팔로우 버튼 누르기 1번(두 번째 사용자 대신) · QR 코드 스캔 누르기 1번)',
  params: z.object({}),
  expected: null,
});

const UI_NOTI_008 = defineCase({
  tcId: 'MDA-UI-NOTI-008',
  name: '부스트 알림에 "님이 부스트했습니다:" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자가 일반 회원 글을 부스트한 알림 1건'],
  params: z.object({}),
  expected: null,
});

const UI_NOTI_009 = defineCase({
  tcId: 'MDA-UI-NOTI-009',
  name: '좋아요 알림에 "개의 즐겨찾기:" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자가 일반 회원 글에 좋아요한 알림 1건'],
  params: z.object({}),
  expected: null,
});

const UI_NOTI_010 = defineCase({
  tcId: 'MDA-UI-NOTI-010',
  name: '묶인 부스트 알림에 "및 n 외 부스트함:" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자와 프로필 고쳐도 되는 계정이 같은 일반 회원 글을 부스트한 알림', '일반 회원 로그인 상태; 두 번째 사용자와 프로필 고쳐도 되는 계정이 같은 일반 회원 글에 좋아요한 알림'],
  params: z.object({}),
  expected: null,
});

const UI_NOTI_014 = defineCase({
  tcId: 'MDA-UI-NOTI-014',
  name: '인용 알림에 "가 당신의 게시물을 인용했습니다:" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자가 일반 회원 글을 인용한 알림 1건'],
  params: z.object({}),
  expected: null,
});

const UI_NOTI_015 = defineCase({
  tcId: 'MDA-UI-NOTI-015',
  name: '새 글 알림에 "가 방금 게시함" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 두 번째 사용자 새 글 알림을 켠 상태; 두 번째 사용자의 새 공개 글 1건'],
  held: '보류 — 3번 Fail(「id=org.joinmastodon.android:id/notifications_btn」가 15000ms 안에 안 보인다) — 직접 해 보면 두 번째 사용자 프로필의 종을 켜고 새 글을 게시하면 "가 방금 게시함" 알림이 뜨지만, 이 프로시저 안에서는 디바이스마다 종 버튼이나 새 글 알림을 못 본다 (해 본 것: 20261207185216116-새글알림-종켜기-1.json · 20261207185313175-새글알림-종켜기-2.json · 20261207185404287-새글알림-종켜기-3.json · 종 켜기 뒤 새 글 게시와 [알림] 화면 새로고침 3번)',
  params: z.object({}),
  expected: null,
});

const UI_NOTI_016 = defineCase({
  tcId: 'MDA-UI-NOTI-016',
  name: '수정 알림에 "님이 당신이 참여한 게시글을 편집했습니다." 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 부스트한 두 번째 사용자 글; 두 번째 사용자가 그 글을 수정한 알림'],
  held: '보류 — 두 번째 사용자의 글을 수정하는 API 경로가 가이드 · 앱 조작 맵에 없다 (해 본 것: 20261205105508609-알림목록보기.json · 알림 목록 열기 1번)',
  params: z.object({}),
  expected: null,
});

const UI_NOTI_020 = defineCase({
  tcId: 'MDA-UI-NOTI-020',
  name: '컬렉션 알림에 "added you to a collection" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자가 일반 회원을 컬렉션에 넣은 알림'],
  held: '보류 — 두 번째 사용자가 일반 회원을 넣은 컬렉션을 만드는 API 경로가 가이드 · 앱 조작 맵에 없다 (해 본 것: 20261205105533200-내프로필탭보기.json · 내 프로필 탭 보기 1번)',
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-046',
  name: '알림 탭에서 팔로우 요청 · 팔로우 · 부스트 · 좋아요 · 인용 · 새 글 · 수정 · 컬렉션 알림 글자를 차례로 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_NOTI_004, UI_NOTI_008, UI_NOTI_009, UI_NOTI_010, UI_NOTI_014, UI_NOTI_007, UI_NOTI_006, UI_NOTI_016, UI_NOTI_020, UI_NOTI_015],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 셋째 = 계정꺼내기(params.editId, params.editPassword);
  const 알림 = new 알림화면(driver);
  const 프로필 = new 프로필화면(driver);
  const 상세 = new 글상세화면(driver);
  const 둘째이름 = 사용자명(둘째.아이디);
  const 요청아바타 = 'req_yoon 님의 프로필로 이동';
  const 부스트받을글 = 'QA MDA-TP-046 부스트받음';
  const 좋아요받을글 = 'QA MDA-TP-046 좋아요받음';
  const 묶음글 = 'QA MDA-TP-046 묶음';
  const 새글 = 'QA MDA-TP-046 새 글';
  const 인용받을글 = 'QA MDA-TP-046 인용받음';
  const 인용한글 = 'QA MDA-TP-046 인용함';
  const 수정될글 = 'QA MDA-TP-046 수정될 글';

  const 알림열기 = async (): Promise<void> => {
    await 탭줄로돌아가기(driver);
    await 알림.열고탭줄보이기();
  };
  const 종맞추기 = async (켜기: boolean): Promise<void> => {
    await 사람프로필로(driver, 둘째이름);
    const 켜짐 = (await 프로필.알림종설명읽기()).includes('끄기');
    if (켜짐 !== 켜기) await 프로필.알림종누르기();
  };

  await test.cleanup('일반 회원 · 두 번째 사용자가 올린 QA MDA-TP-046 글 삭제와 두 번째 사용자의 일반 회원 팔로우 해제', async () => {
    await 팔로우하기(둘째, 사용자명(회원.아이디), false);
    await 내글비우기(둘째, 'QA MDA-TP-046');
    await 내글비우기(회원, 'QA MDA-TP-046');
  });

  await test.step('홈 화면 진입', async () => {
    const 부스트번호 = await 글올리기(회원, 부스트받을글);
    const 좋아요번호 = await 글올리기(회원, 좋아요받을글);
    const 묶음번호 = await 글올리기(회원, 묶음글);
    await 글반응하기(둘째, 부스트번호, '부스트');
    await 글반응하기(둘째, 좋아요번호, '좋아요');
    await 글반응하기(둘째, 묶음번호, '부스트');
    await 글반응하기(셋째, 묶음번호, '부스트');
    await 글반응하기(둘째, 묶음번호, '좋아요');
    await 글반응하기(셋째, 묶음번호, '좋아요');
    await 홈에들어가기(driver);
  });

  await test.case(UI_NOTI_004, async () => {
    await test.step('두 번째 사용자가 일반 회원을 팔로우', async () => {
      await 팔로우하기(둘째, 사용자명(회원.아이디), false);
      await 팔로우하기(둘째, 사용자명(회원.아이디));
    });
    await test.step('[알림] 화면의 팔로우 알림까지 스크롤', async () => {
      await 알림열기();
      await verify('[알림] 화면이 노출된다', await 알림.떴나(), true, { blocker: true });
      await 알림.맨위로굴리기();
      await 알림.알림뜰때까지(`${둘째이름} 님이 나를`);
      await verify('팔로우 알림에 "님이 나를 팔로우했습니다" 문구가 노출된다', (await 알림.알림줄글읽기(`${둘째이름} 님이 나를`)).includes('님이 나를 팔로우했습니다'), true);
    });
  });

  await test.case(UI_NOTI_008, async () => {
    await test.step('[알림] 화면의 부스트 알림까지 스크롤', async () => {
      await 알림열기();
      await verify('[알림] 화면이 노출된다', await 알림.떴나(), true, { blocker: true });
      await 목록에글자보일때까지(driver, 부스트받을글, () => 알림.당겨서새로고침());
      await verify('부스트 알림에 "님이 부스트했습니다:" 문구가 노출된다', (await 위쪽글읽기(driver, 부스트받을글)).includes('님이 부스트했습니다:'), true);
    });
  });

  await test.case(UI_NOTI_009, async () => {
    await test.step('[알림] 화면의 좋아요 알림까지 스크롤', async () => {
      await 알림열기();
      await verify('[알림] 화면이 노출된다', await 알림.떴나(), true, { blocker: true });
      await 알림.알림뜰때까지(좋아요받을글);
      await verify('좋아요 알림에 "개의 즐겨찾기:" 문구가 노출된다', (await 위쪽글읽기(driver, 좋아요받을글)).includes('개의 즐겨찾기:'), true);
    });
  });

  await test.case(UI_NOTI_010, async () => {
    await test.step('[알림] 화면의 묶인 부스트 알림까지 스크롤', async () => {
      await 알림열기();
      await verify('[알림] 화면이 노출된다', await 알림.떴나(), true, { blocker: true });
      await 알림.맨위로굴리기();
      await 알림.알림뜰때까지('외 부스트함');
      await verify('묶인 부스트 알림에 "및 n 외 부스트함:" 문구가 노출된다', /및 \d+ 외 부스트함:/.test(await 알림.알림줄글읽기('외 부스트함')), true);
    });
    await test.step('[알림] 화면의 묶인 좋아요 알림까지 스크롤', async () => {
      await 알림.맨위로굴리기();
      await 알림.알림뜰때까지('개 다른 즐겨찾기');
      const 글들 = await 알림.보이는알림글모두();
      await verify('묶인 좋아요 알림에 "및 n 개 다른 즐겨찾기" 문구가 노출된다', 글들.some((글) => /및 \d+ 개 다른 즐겨찾기/.test(글)), true);
    });
  });

  await test.case(UI_NOTI_014, async () => {
    await test.step('[알림] 화면의 인용 알림까지 스크롤', async () => {
      const 인용받을번호 = await 글올리기(회원, 인용받을글);
      await 인용글게시(둘째, 인용한글, 인용받을번호);
      await 알림열기();
      await verify('[알림] 화면에 인용 알림이 표시된다', await 목록에글자보일때까지(driver, 인용한글, () => 알림.당겨서새로고침()), true, { blocker: true });
      await verify('인용 알림에 "가 당신의 게시물을 인용했습니다:" 문구가 노출된다', (await 위쪽글읽기(driver, 인용한글)).includes('가 당신의 게시물을 인용했습니다:'), true);
    });
    await test.step('인용 알림 선택', async () => {
      await 알림.알림줄누르기(인용한글);
      await verify('인용 글 상세 화면으로 이동한다', await 상세.떴나(), true);
    });
  });

  await test.case(UI_NOTI_007, async () => {
    await test.step('req_yoon 팔로우 요청 알림 선택', async () => {
      await 알림열기();
      await verify('[알림] 화면이 노출된다', await 알림.떴나(), true, { blocker: true });
      const 아바타 = await 설명요소다보이게(driver, 요청아바타);
      if (아바타 !== undefined) await 아바타.click();
      await verify('req_yoon [프로필] 화면으로 이동한다', (await 프로필.떴나()) && (await 프로필.계정이름읽기()).includes('@req_yoon'), true);
    });
  });

  await test.case(UI_NOTI_006, async () => {
    await test.step('[알림] 화면의 req_yoon 팔로우 요청 알림까지 스크롤', async () => {
      await 알림열기();
      await verify('[알림] 화면이 노출된다', await 알림.떴나(), true, { blocker: true });
      await 설명요소다보이게(driver, 요청아바타);
      const 글칸 = await 설명아래요소(driver, 요청아바타, 'text');
      await verify('팔로우 요청 알림에 "님이 나에게 팔로우 요청을 보냄" 문구가 노출된다', 글칸 === undefined ? false : (await 글칸.getText()).includes('님이 나에게 팔로우 요청을 보냄'), true);
      await verify('팔로우 요청 알림에 [확정] 버튼이 노출된다', (await 설명아래요소(driver, 요청아바타, 'notification_approve')) !== undefined, true);
      await verify('팔로우 요청 알림에 [삭제] 버튼이 노출된다', (await 설명아래요소(driver, 요청아바타, 'notification_decline')) !== undefined, true);
    });
  });

  await test.case(UI_NOTI_016, async () => {
    await test.step('[알림] 화면의 수정 알림까지 스크롤', async () => {
      const 수정될번호 = await 글올리기(둘째, 수정될글);
      await 글반응하기(회원, 수정될번호, '부스트');
      await 알림열기();
      await verify('[알림] 화면에 수정 알림이 표시된다', await 목록에글자보일때까지(driver, 수정될글, () => 알림.당겨서새로고침()), true, { blocker: true });
      await verify('수정 알림에 "님이 당신이 참여한 게시글을 편집했습니다." 문구가 노출된다', (await 위쪽글읽기(driver, 수정될글)).includes('님이 당신이 참여한 게시글을 편집했습니다.'), true);
    });
    await test.step('수정 알림 선택', async () => {
      await 알림.알림줄누르기(수정될글);
      await verify('수정된 글 상세 화면으로 이동한다', await 상세.떴나(), true);
    });
  });

  await test.case(UI_NOTI_020, async () => {
    await test.step('[알림] 화면의 컬렉션 알림까지 스크롤', async () => {
      await 알림열기();
      await verify('[알림] 화면이 노출된다', await 알림.떴나(), true, { blocker: true });
      await verify('컬렉션 알림에 "added you to a collection" 문구가 노출된다', await 알림.알림뜰때까지('added you to a collection'), true);
    });
    await test.step('컬렉션 알림 선택', async () => {
      await 알림.알림줄누르기('added you to a collection');
      await verify('컬렉션 화면으로 이동한다', await 알림.떴나(3_000), false);
    });
  });

  await test.case(UI_NOTI_015, async () => {
    await test.step('[알림] 화면의 새 글 알림까지 스크롤', async () => {
      await 종맞추기(true);
      await 글올리기(둘째, 새글);
      await 알림열기();
      await verify('[알림] 화면이 노출된다', await 알림.떴나(), true, { blocker: true });
      await 목록에글자보일때까지(driver, 새글, () => 알림.당겨서새로고침());
      await verify('새 글 알림에 "가 방금 게시함" 문구가 노출된다', (await 위쪽글읽기(driver, 새글)).includes('가 방금 게시함'), true);
    });
    await test.step('새 글 알림 선택', async () => {
      await 알림.알림줄누르기(새글);
      await verify('새 글 상세 화면으로 이동한다', await 상세.떴나(), true);
      await 종맞추기(false);
    });
  });
});
