import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신고된글삭제조치, 중재경고보내기 } from './helpers/admin.helper.js';
import { 꾸러미, 사용자명 } from './helpers/app.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글올리기, 내글비우기 } from './helpers/mastodon-api.helper.js';
import { 글신고보내기, 중재알림지우기 } from './helpers/prep-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 크롬떴나 } from './helpers/system.helper.js';
import { 목록에글자보일때까지 } from './helpers/timeline.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 알림화면 } from './pages/notifications.page.js';

const UI_NOTI_035 = defineCase({
  tcId: 'MDA-UI-NOTI-035',
  name: '중재 경고 알림에 "당신의 계정은 중재 경고를 받았습니다." 문구가 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 사용자 로그인 상태; 관리자가 두 번째 사용자에게 중재 경고를 보낸 상태'],
  params: z.object({
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: null,
});

const UI_NOTI_036 = defineCase({
  tcId: 'MDA-UI-NOTI-036',
  name: '중재 알림에 "당신의 게시물 몇 개가 삭제되었습니다." 문구가 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 사용자 로그인 상태; 관리자가 일반 신고로 두 번째 사용자 글 1건을 삭제한 상태'],
  params: z.object({}),
  expected: null,
});

const FN_NOTI_032 = defineCase({
  tcId: 'MDA-FN-NOTI-032',
  name: '[알림] 화면 관리자가 알림 보내기를 끄고 경고한 뒤 [알림] 화면 새로고침 시 중재 경고 알림이 표시되지 않는다',
  platforms: ['android'],
  precondition: ['두 번째 사용자 로그인 상태; 관리자가 알림 보내기를 끄고 두 번째 사용자에게 경고한 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_NOTI_033 = defineCase({
  tcId: 'MDA-FN-NOTI-033',
  name: '[알림] 화면 스팸 신고 조치 뒤 [알림] 화면 새로고침 시 글 삭제 알림이 표시되지 않는다',
  platforms: ['android'],
  precondition: ['두 번째 사용자 로그인 상태; 관리자가 스팸 신고로 두 번째 사용자 글 1건을 삭제한 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-248',
  name: '알림 — 관리자가 두 번째 사용자를 경고하고 글을 삭제한 뒤 중재 알림이 오는지 본다',
  platforms: ['android'],
  precondition: ['두 번째 사용자 로그인 상태'],
  launchIntent: 로그인된채켜기('user2Id', 'user2Password'),
  keepAppData: true,
  cases: [UI_NOTI_035, UI_NOTI_036, FN_NOTI_032, FN_NOTI_033],
});

test(procedure, async ({ driver, params, admin }) => {
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 관리자 = 계정꺼내기(params.adminId, params.adminPassword);
  const 둘째이름 = 사용자명(둘째.아이디);
  const 알림 = new 알림화면(driver);
  const 표시 = 'QA MDA-TP-248';
  const 경고문구 = '당신의 계정은 중재 경고를 받았습니다.';
  const 삭제문구 = '당신의 게시물 몇 개가 삭제되었습니다.';

  const 알림에뜰때까지 = async (글자: string): Promise<boolean> => {
    await 알림.열고탭줄보이기();
    return 목록에글자보일때까지(driver, 글자, () => 알림.당겨서새로고침());
  };
  const 글신고하고삭제조치 = async (분류: 'spam' | 'other'): Promise<void> => {
    const 글 = await 글올리기(둘째, `${표시} ${분류} 신고 대상`);
    await 신고된글삭제조치(관리자, await 글신고보내기(회원, 둘째이름, 글, 분류));
  };
  const 뒤에온멘션뜰때까지 = async (글: string): Promise<boolean> => {
    await 글올리기(회원, `@${둘째이름} ${표시} ${글}`);
    return 알림에뜰때까지(`${표시} ${글}`);
  };

  await test.cleanup('두 번째 사용자에게 온 중재 경고 · 글 삭제 알림과 QA MDA-TP-248 글 삭제', async () => {
    await 중재알림지우기(둘째, ['none', 'delete_statuses']);
    await 내글비우기(둘째, 표시);
    await 내글비우기(회원, 표시);
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    await verify('두 번째 사용자 로그인 상태', await new 홈화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(UI_NOTI_035, async () => {
    await test.step('관리자가 두 번째 사용자에게 보낸 중재 경고 알림까지 스크롤', async () => {
      await 중재경고보내기(admin, 둘째이름, `${표시} 경고`);
      await verify('중재 경고 알림에 "당신의 계정은 중재 경고를 받았습니다." 문구가 노출된다', await 알림에뜰때까지(경고문구), true, { blocker: true });
      await verify('중재 경고 알림에 [더 학습하기] 버튼이 노출된다', await 알림.더학습하기글읽기(), '더 학습하기');
    });
    await test.step('중재 경고 알림의 [더 학습하기] 버튼 선택', async () => {
      await verify('[알림] 화면에 중재 경고 알림이 표시된다', await 알림.중재알림보이나(경고문구), true, { blocker: true });
      await 알림.더학습하기누르기();
      await verify('웹 브라우저로 이동한다', await 크롬떴나(driver), true);
      await driver.activateApp(꾸러미);
    });
  });

  await test.case(UI_NOTI_036, async () => {
    await test.step('관리자가 일반 신고로 글을 삭제한 알림까지 스크롤', async () => {
      await 글신고하고삭제조치('other');
      await verify('중재 알림에 "당신의 게시물 몇 개가 삭제되었습니다." 문구가 노출된다', await 알림에뜰때까지(삭제문구), true);
    });
  });

  await test.case(FN_NOTI_032, async () => {
    await test.step('관리자가 알림 보내기를 끄고 경고한 뒤 [알림] 화면 새로고침', async () => {
      await 중재알림지우기(둘째, ['none']);
      await 중재경고보내기(admin, 둘째이름, `${표시} 알림 끔`, false);
      await verify('경고 뒤에 온 멘션 알림이 표시된다', await 뒤에온멘션뜰때까지('경고 뒤 멘션'), true, { blocker: true });
      await verify('중재 경고 알림이 표시되지 않는다', await 알림.중재알림보이나(경고문구), false);
    });
  });

  await test.case(FN_NOTI_033, async () => {
    await test.step('스팸 신고 조치 뒤 [알림] 화면 새로고침', async () => {
      await 중재알림지우기(둘째, ['delete_statuses']);
      await 글신고하고삭제조치('spam');
      await verify('조치 뒤에 온 멘션 알림이 표시된다', await 뒤에온멘션뜰때까지('조치 뒤 멘션'), true, { blocker: true });
      await verify('글 삭제 알림이 표시되지 않는다', await 알림.중재알림보이나(삭제문구), false);
    });
  });
});
