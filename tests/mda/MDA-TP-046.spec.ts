import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 사용자명 } from './helpers/app.helper.js';
import { 인용글게시 } from './helpers/poll.helper.js';
import { 목록에글자보일때까지, 위쪽글읽기, 탭줄로돌아가기 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글반응하기, 글올리기, 내글비우기, 팔로우하기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 알림화면 } from './pages/notifications.page.js';
import { 글상세화면 } from './pages/status-detail.page.js';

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

export const procedure = defineProcedure({
  procId: 'MDA-TP-046',
  name: '알림 탭에서 팔로우 요청 · 팔로우 · 부스트 · 좋아요 · 인용 · 새 글 · 수정 · 컬렉션 알림 글자를 차례로 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_NOTI_004, UI_NOTI_008, UI_NOTI_009, UI_NOTI_010, UI_NOTI_014],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 셋째 = 계정꺼내기(params.editId, params.editPassword);
  const 알림 = new 알림화면(driver);
  const 상세 = new 글상세화면(driver);
  const 둘째이름 = 사용자명(둘째.아이디);
  const 부스트받을글 = 'QA MDA-TP-046 부스트받음';
  const 좋아요받을글 = 'QA MDA-TP-046 좋아요받음';
  const 묶음글 = 'QA MDA-TP-046 묶음';
  const 인용받을글 = 'QA MDA-TP-046 인용받음';
  const 인용한글 = 'QA MDA-TP-046 인용함';

  const 알림열기 = async (): Promise<void> => {
    await 탭줄로돌아가기(driver);
    await 알림.열고탭줄보이기();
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
});
