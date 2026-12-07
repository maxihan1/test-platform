import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 목록에글자보일때까지, 사람프로필로, 탭줄로돌아가기 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 크롬떴나, 앱으로돌아오기 } from './helpers/system.helper.js';
import { 알림화면 } from './pages/notifications.page.js';
import { 프로필화면 } from './pages/profile.page.js';

const UI_NOTI_017 = defineCase({
  tcId: 'MDA-UI-NOTI-017',
  name: '중재 경고 알림에 설명이 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 사용자 로그인 상태; 운영자가 두 번째 사용자에게 중재 경고를 보낸 상태', '두 번째 사용자 로그인 상태; 운영자가 두 번째 사용자가 팔로우하던 서버를 차단한 상태'],
  held: '보류 — 테스트 계정 없음 — 관리자 계정은 웹 로그인이 2단계 인증 화면에 머물러 토큰을 못 받는다',
  params: z.object({
    loginId: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    loginPassword: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

const UI_NOTI_018 = defineCase({
  tcId: 'MDA-UI-NOTI-018',
  name: '"당신의 계정은 중재 경고를 받았습니다." 문구가 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 사용자 로그인 상태; 운영자가 두 번째 사용자에게 경고 조치를 한 상태', '두 번째 사용자 로그인 상태; 운영자가 두 번째 사용자 계정을 정지한 상태', '두 번째 사용자 로그인 상태; 운영자가 두 번째 사용자 글 몇 개를 삭제한 상태'],
  held: '보류 — 테스트 계정 없음 — 관리자 계정은 웹 로그인이 2단계 인증 화면에 머물러 토큰을 못 받는다',
  params: z.object({}),
  expected: null,
});

const FN_NOTI_009 = defineCase({
  tcId: 'MDA-FN-NOTI-009',
  name: '[알림] 화면 알림을 끈 조치 뒤 [알림] 화면 새로고침 시 중재 경고 알림이 표시되지 않는다',
  platforms: ['android'],
  precondition: ['두 번째 사용자 로그인 상태; 운영자가 알림 보내기를 끄고 두 번째 사용자에게 경고 조치한 상태'],
  held: '보류 — 테스트 계정 없음 — 관리자 계정은 웹 로그인이 2단계 인증 화면에 머물러 토큰을 못 받는다',
  params: z.object({}),
  expected: null,
});

const FN_NOTI_010 = defineCase({
  tcId: 'MDA-FN-NOTI-010',
  name: '[알림] 화면 스팸 신고 조치 뒤 [알림] 화면 새로고침 시 중재 경고 알림이 표시되지 않는다',
  platforms: ['android'],
  precondition: ['두 번째 사용자 로그인 상태; 운영자가 스팸 신고로 두 번째 사용자 글을 조치한 상태'],
  held: '보류 — 테스트 계정 없음 — 관리자 계정은 웹 로그인이 2단계 인증 화면에 머물러 토큰을 못 받는다',
  params: z.object({}),
  expected: null,
});

const FN_ROLE_001 = defineCase({
  tcId: 'MDA-FN-ROLE-001',
  name: '[알림] 화면 동결된 계정으로 [알림] 탭 선택 시 알림 목록이 표시되지 않는다',
  platforms: ['android'],
  precondition: ['두 번째 사용자 로그인 상태; 운영자가 두 번째 사용자 계정을 동결한 상태'],
  techniques: ['동등 분할'],
  held: '보류 — 테스트 계정 없음 — 관리자 계정은 웹 로그인이 2단계 인증 화면에 머물러 토큰을 못 받는다',
  params: z.object({}),
  expected: null,
});

const FN_STATE_002 = defineCase({
  tcId: 'MDA-FN-STATE-002',
  name: '[프로필] 화면 시드 hana_photo 프로필의 [팔로우] 버튼 선택 시 [팔로우] 버튼이 요청됨 상태로 변경된다',
  platforms: ['android'],
  precondition: ['두 번째 사용자 로그인 상태; 운영자가 두 번째 사용자 계정을 제한한 상태; 두 번째 사용자가 시드 hana_photo 를 팔로우하지 않는 상태'],
  held: '보류 — 테스트 계정 없음 — 관리자 계정은 웹 로그인이 2단계 인증 화면에 머물러 토큰을 못 받는다',
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-054',
  name: '운영자 조치를 받은 두 번째 사용자 계정으로 중재 알림과 막힌 화면을 본다',
  platforms: ['android'],
  precondition: ['두 번째 사용자 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  cases: [UI_NOTI_017, UI_NOTI_018, FN_NOTI_009, FN_NOTI_010, FN_ROLE_001, FN_STATE_002],
});

test(procedure, async ({ driver, params }) => {
  계정꺼내기(params.loginId, params.loginPassword);
  const 알림 = new 알림화면(driver);
  const 프로필 = new 프로필화면(driver);

  const 알림열기 = async (): Promise<void> => {
    await 탭줄로돌아가기(driver);
    await 알림.열기();
  };

  await test.cleanup('치울 것 없음 — 운영자 조치는 운영툴에서 되돌린다', async () => undefined);

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_NOTI_017, async () => {
    await test.step('[알림] 화면의 중재 경고 알림까지 스크롤', async () => {
      await 알림열기();
      await verify('[알림] 화면이 노출된다', await 알림.떴나(), true, { blocker: true });
      await 알림.알림뜰때까지('중재');
      await verify('중재 경고 알림에 설명이 노출된다', (await 알림.알림줄글읽기('중재')).trim() !== '', true);
      await verify('중재 경고 알림에 [더 학습하기] 링크가 노출된다', await 알림.알림뜰때까지('더 학습하기', 2), true);
    });
    await test.step('중재 경고 알림 선택', async () => {
      await 알림.알림줄누르기('중재');
      await verify('웹 브라우저로 이동한다', await 크롬떴나(driver), true);
      await 앱으로돌아오기(driver, 알림화면.탭줄);
    });
    await test.step('[알림] 화면의 관계 단절 알림까지 스크롤', async () => {
      await 알림.알림뜰때까지('관계');
      await verify('관계 단절 알림에 설명이 노출된다', (await 알림.알림줄글읽기('관계')).trim() !== '', true);
    });
  });

  await test.case(UI_NOTI_018, async () => {
    await test.step('[알림] 화면의 경고 조치 알림까지 스크롤', async () => {
      await 알림열기();
      await verify('[알림] 화면이 노출된다', await 알림.떴나(), true, { blocker: true });
      await verify('"당신의 계정은 중재 경고를 받았습니다." 문구가 노출된다', await 알림.알림뜰때까지('당신의 계정은 중재 경고를 받았습니다.'), true);
    });
    await test.step('[알림] 화면의 정지 조치 알림까지 스크롤', async () => {
      await verify('"당신의 계정이 정지되었습니다." 문구가 노출된다', await 알림.알림뜰때까지('당신의 계정이 정지되었습니다.'), true);
    });
    await test.step('[알림] 화면의 글 삭제 조치 알림까지 스크롤', async () => {
      await verify('"당신의 게시물 몇 개가 삭제되었습니다." 문구가 노출된다', await 알림.알림뜰때까지('당신의 게시물 몇 개가 삭제되었습니다.'), true);
    });
  });

  await test.case(FN_NOTI_009, async () => {
    await test.step('알림을 끈 조치 뒤 [알림] 화면 새로고침', async () => {
      await 알림열기();
      await verify('[알림] 화면이 노출된다', await 알림.떴나(), true, { blocker: true });
      await verify('중재 경고 알림이 표시되지 않는다', await 목록에글자보일때까지(driver, '중재 경고', () => 알림.당겨서새로고침(), 6_000), false);
    });
  });

  await test.case(FN_NOTI_010, async () => {
    await test.step('스팸 신고 조치 뒤 [알림] 화면 새로고침', async () => {
      await 알림열기();
      await verify('[알림] 화면이 노출된다', await 알림.떴나(), true, { blocker: true });
      await verify('중재 경고 알림이 표시되지 않는다', await 목록에글자보일때까지(driver, '중재 경고', () => 알림.당겨서새로고침(), 6_000), false);
    });
  });

  await test.case(FN_ROLE_001, async () => {
    await test.step('동결된 계정으로 [알림] 탭 선택', async () => {
      await 알림열기();
      await verify('[알림] 화면이 노출된다', await 알림.떴나(), true, { blocker: true });
      await verify('알림 목록이 표시되지 않는다', (await 알림.보이는알림글들()).length, 0);
    });
  });

  await test.case(FN_STATE_002, async () => {
    await test.step('시드 hana_photo 프로필의 [팔로우] 버튼 선택', async () => {
      await 사람프로필로(driver, 'hana_photo');
      await verify('[프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      const 전 = await 프로필.동작버튼글읽기();
      await 프로필.동작버튼누르기();
      await verify('[팔로우] 버튼이 요청됨 상태로 변경된다', await 프로필.동작버튼글바뀔때까지(전), '요청됨');
    });
  });
});
