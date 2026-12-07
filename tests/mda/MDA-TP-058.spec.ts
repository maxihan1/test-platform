import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 홈으로 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 알림설정화면 } from './pages/notification-settings.page.js';

const UI_NOTISET_004 = defineCase({
  tcId: 'MDA-UI-NOTISET-004',
  name: '[언급과 답장] 체크박스가 체크 상태로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 알림 종류 체크를 바꾼 적 없는 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const UI_NOTISET_003 = defineCase({
  tcId: 'MDA-UI-NOTISET-003',
  name: '[누구나] 선택지가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [알림] 설정 화면'],
  params: z.object({}),
  expected: null,
});

const FN_NOTISET_005 = defineCase({
  tcId: 'MDA-FN-NOTISET-005',
  name: '[알림 설정] 화면 [부스트] 체크 해제 시 서버 푸시 구독의 부스트 알림 값이 꺼짐으로 저장된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 알림 종류 [부스트] 체크'],
  held: '보류 — 서버 푸시 구독은 앱이 받은 토큰으로만 읽힌다 (해 본 것: 20261205105748207-설정알림과암호.json · 설정 알림 열기 1번)',
  params: z.object({}),
  expected: null,
});

const UI_NOTISET_002 = defineCase({
  tcId: 'MDA-UI-NOTISET-002',
  name: '[모두 일시 중지] 부제가 "끄기"로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 알림 일시 중지 꺼짐'],
  params: z.object({}),
  expected: null,
});

const UI_NOTISET_001 = defineCase({
  tcId: 'MDA-UI-NOTISET-001',
  name: '"모든 알림 일시 중단" 창이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 알림 일시 중지 꺼짐'],
  params: z.object({}),
  expected: null,
});

const FN_NOTISET_003 = defineCase({
  tcId: 'MDA-FN-NOTISET-003',
  name: '[알림 설정] 화면 [모든 알림 일시 중단] 창에서 [30분] 선택 시 [모두 일시 중지] 부제가 "에 종료" 형태로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [모든 알림 일시 중단] 창'],
  params: z.object({}),
  expected: null,
});

const UI_NOTISET_006 = defineCase({
  tcId: 'MDA-UI-NOTISET-006',
  name: '"에 알림이 다시 시작됩니다." 배너가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 알림 일시 중지 30분 켜짐'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-058',
  name: '알림 설정에서 종류 체크 · 알림 받기를 보고 체크를 바꾼 뒤 일시 중지 창을 열어 30분을 고른다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_NOTISET_004, UI_NOTISET_003, UI_NOTISET_002, UI_NOTISET_001, FN_NOTISET_003, UI_NOTISET_006, FN_NOTISET_005],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 설정 = new 알림설정화면(driver);
  const 일시중지 = '모두 일시 중지';

  const 설정열기 = async (): Promise<void> => {
    await 홈으로(driver);
    await 설정.홈에서열기(회원.아이디);
  };

  await test.cleanup('치울 것 없음 — 알림 일시 중지는 마지막 케이스가 끈다', async () => undefined);

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_NOTISET_004, async () => {
    await test.step('[설정]의 [알림] 화면 진입', async () => {
      await 설정열기();
      await verify('[알림 설정] 화면이 노출된다', await 설정.떴나(), true, { blocker: true });
      await verify('[언급과 답장] 체크박스가 체크 상태로 표시된다', await 설정.체크됐나('언급과 답장'), true);
      await verify('[부스트] 체크박스가 체크 상태로 표시된다', await 설정.체크됐나('부스트'), true);
      await verify('[좋아함] 체크박스가 체크 상태로 표시된다', await 설정.체크됐나('좋아함'), true);
      await verify('[새 팔로워] 체크박스가 체크 상태로 표시된다', await 설정.체크됐나('새 팔로워'), true);
      await verify('[투표] 체크박스가 체크 상태로 표시된다', await 설정.체크됐나('투표'), true);
      await verify('[새로운 게시물] 체크박스가 체크 상태로 표시된다', await 설정.체크됐나('새로운 게시물'), true);
      await verify('[인용] 체크박스가 체크 상태로 표시된다', await 설정.체크됐나('인용'), true);
    });
  });

  await test.case(UI_NOTISET_003, async () => {
    await test.step('[알림 받기] 항목 선택', async () => {
      await 설정열기();
      await verify('[알림 설정] 화면이 노출된다', await 설정.떴나(), true, { blocker: true });
      await 설정.항목누르기('알림 받기');
      const 선택지 = await 설정.창선택지글자들();
      await verify('[누구나] 선택지가 노출된다', 선택지.includes('누구나'), true);
      await verify('[나를 팔로우하는 사람들] 선택지가 노출된다', 선택지.includes('나를 팔로우하는 사람들'), true);
      await verify('[내가 팔로우하는 사람들] 선택지가 노출된다', 선택지.includes('내가 팔로우하는 사람들'), true);
      await verify('[알림 받지않기] 선택지가 노출된다', 선택지.includes('알림 받지않기'), true);
      await 설정.창닫기();
    });
  });

  await test.case(UI_NOTISET_002, async () => {
    await test.step('[알림] 설정 화면의 [모두 일시 중지] 항목까지 스크롤', async () => {
      await 설정열기();
      await verify('[알림 설정] 화면이 노출된다', await 설정.떴나(), true, { blocker: true });
      await 설정.항목보이나(일시중지);
      await verify('[모두 일시 중지] 부제가 "끄기"로 표시된다', await 설정.부제읽기(일시중지), '끄기');
    });
  });

  await test.case(UI_NOTISET_001, async () => {
    await test.step('[모두 일시 중지] 스위치 켜기', async () => {
      await 설정열기();
      await verify('[알림 설정] 화면이 노출된다', await 설정.떴나(), true, { blocker: true });
      await 설정.일시중지스위치누르기();
      await verify('"모든 알림 일시 중단" 창이 노출된다', await 설정.창제목읽기(), '모든 알림 일시 중단');
      const 선택지 = await 설정.창선택지글자들();
      await verify('[30분] 선택지가 노출된다', 선택지.includes('30분'), true);
      await verify('[1시간] 선택지가 노출된다', 선택지.includes('1시간'), true);
      await verify('[12시간] 선택지가 노출된다', 선택지.includes('12시간'), true);
      await verify('[1일] 선택지가 노출된다', 선택지.includes('1일'), true);
      await verify('[3일] 선택지가 노출된다', 선택지.includes('3일'), true);
      await verify('[1 주] 선택지가 노출된다', 선택지.includes('1 주'), true);
      await 설정.창닫기();
    });
  });

  await test.case(FN_NOTISET_003, async () => {
    await test.step('[모든 알림 일시 중단] 창에서 [30분] 선택', async () => {
      await 설정열기();
      if (!(await 설정.창떴나(1_000))) await 설정.일시중지스위치누르기();
      await verify('[모든 알림 일시 중단] 창 선택지가 표시된다', await 설정.창떴나(), true, { blocker: true });
      await 설정.창선택지누르기('30분');
      await verify('[모두 일시 중지] 부제가 "에 종료" 형태로 표시된다', /에 종료$/.test(await 설정.부제읽기(일시중지)), true);
    });
  });

  await test.case(UI_NOTISET_006, async () => {
    await test.step('일시 중지 중 [알림] 설정 화면 맨 위로 스크롤', async () => {
      await 설정열기();
      if (!(await 설정.일시중지켜졌나())) {
        await 설정.일시중지스위치누르기();
        await 설정.창선택지누르기('30분');
      }
      await verify('[알림 설정] 화면에 [모두 일시 중지]가 켜짐으로 표시된다', await 설정.일시중지켜졌나(), true, { blocker: true });
      await 설정.맨위로굴리기();
      const 글들 = await 설정.화면글자들();
      await verify('"에 알림이 다시 시작됩니다." 배너가 노출된다', 글들.some((글) => 글.endsWith('에 알림이 다시 시작됩니다.')), true);
      await verify('배너에 [지금 재개] 버튼이 노출된다', 글들.includes('지금 재개'), true);
      if (await 설정.일시중지켜졌나()) await 설정.일시중지스위치누르기();
    });
  });
  await test.case(FN_NOTISET_005, async () => {
    await test.step('[부스트] 체크 해제', async () => {
      await 설정열기();
      await verify('[알림 설정] 화면이 노출된다', await 설정.떴나(), true, { blocker: true });
      if (!(await 설정.체크됐나('부스트'))) await 설정.체크누르기('부스트');
      await 설정.체크누르기('부스트');
      await verify('서버 푸시 구독의 부스트 알림 값이 꺼짐으로 저장된다', '푸시 구독 값은 앱이 받은 토큰으로만 읽혀 안 읽힘', '꺼짐');
      await 설정.체크누르기('부스트');
    });
  });

});
