import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 키누르기 } from '@platform/kit/parts';
import { z } from 'zod';

import { 사용자명 } from './helpers/app.helper.js';
import { 홈으로 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글올리기, 내글비우기 } from './helpers/mastodon-api.helper.js';
import { 알림창글자들, 알림창닫기, 푸시누르기, 푸시뜰때까지, 푸시버튼글자들, 푸시버튼누르기, 푸시펼치기 } from './helpers/push.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 알림설정화면 } from './pages/notification-settings.page.js';
import { 프로필화면 } from './pages/profile.page.js';
import { 글상세화면 } from './pages/status-detail.page.js';

const FN_PUSH_003 = defineCase({
  tcId: 'MDA-FN-PUSH-003',
  name: '[푸시 알림] 화면 멘션 직후 기기 알림 영역 진입 시 기기에 멘션 푸시 알림이 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자가 일반 회원을 멘션한 공개 글 1건'],
  held: '보류 — 푸시 알림이 오지 않음 — 두 번째 사용자가 개인 멘션을 게시해도 알림창에 Mastodon 푸시가 없다 (해 본 것: 20261205080841549-푸시-멘션-알림창.json · 두 번째 사용자 멘션 2번 · 알림창 2번)',
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

const UI_PUSH_002 = defineCase({
  tcId: 'MDA-UI-PUSH-002',
  name: '푸시에서 연 멘션 글 상세 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자가 일반 회원을 멘션한 공개 글 1건', '일반 회원 로그인 상태; 두 번째 사용자가 일반 회원을 팔로우한 상태'],
  held: '보류 — 푸시 알림이 오지 않음 — 두 번째 사용자가 개인 멘션을 게시해도 알림창에 Mastodon 푸시가 없다 (해 본 것: 20261205080841549-푸시-멘션-알림창.json · 두 번째 사용자 멘션 2번 · 알림창 2번)',
  params: z.object({}),
  expected: null,
});

const UI_PUSH_003 = defineCase({
  tcId: 'MDA-UI-PUSH-003',
  name: '푸시 알림에 [답장] 버튼이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자가 일반 회원을 멘션한 공개 글 1건'],
  held: '보류 — 푸시 알림이 오지 않음 — 두 번째 사용자가 개인 멘션을 게시해도 알림창에 Mastodon 푸시가 없다 (해 본 것: 20261205080841549-푸시-멘션-알림창.json · 두 번째 사용자 멘션 2번 · 알림창 2번)',
  params: z.object({}),
  expected: null,
});

const UI_PUSH_004 = defineCase({
  tcId: 'MDA-UI-PUSH-004',
  name: '푸시 알림에 [부스트] 버튼이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자가 일반 회원에게 보낸 개인 멘션 1건'],
  held: '보류 — 푸시 알림이 오지 않음 — 두 번째 사용자가 개인 멘션을 게시해도 알림창에 Mastodon 푸시가 없다 (해 본 것: 20261205080841549-푸시-멘션-알림창.json · 두 번째 사용자 멘션 2번 · 알림창 2번)',
  params: z.object({}),
  expected: null,
});

const UI_PUSH_005 = defineCase({
  tcId: 'MDA-UI-PUSH-005',
  name: '푸시 알림 버튼이 "즐겨찾기된"으로 변경된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자가 일반 회원을 멘션한 공개 글 1건'],
  held: '보류 — 푸시 알림이 오지 않음 — 두 번째 사용자가 개인 멘션을 게시해도 알림창에 Mastodon 푸시가 없다 (해 본 것: 20261205080841549-푸시-멘션-알림창.json · 두 번째 사용자 멘션 2번 · 알림창 2번)',
  params: z.object({}),
  expected: null,
});

const UI_PUSH_006 = defineCase({
  tcId: 'MDA-UI-PUSH-006',
  name: '푸시 알림이 "Mastodon" 요약 알림으로 묶여 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자가 만든 멘션 푸시 알림 4건'],
  held: '보류 — 푸시 알림이 오지 않음 — 두 번째 사용자가 개인 멘션을 게시해도 알림창에 Mastodon 푸시가 없다 (해 본 것: 20261205080841549-푸시-멘션-알림창.json · 두 번째 사용자 멘션 2번 · 알림창 2번)',
  params: z.object({}),
  expected: null,
});

const FN_NOTISET_006 = defineCase({
  tcId: 'MDA-FN-NOTISET-006',
  name: '[푸시 알림] 화면 인용 직후 기기 알림 영역 진입 시 인용 푸시 알림이 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 알림 종류 [인용] 켜짐; 두 번째 사용자가 일반 회원 글을 인용한 상태'],
  held: '보류 — 푸시 알림이 오지 않음 — 두 번째 사용자가 개인 멘션을 게시해도 알림창에 Mastodon 푸시가 없다 (해 본 것: 20261205080841549-푸시-멘션-알림창.json · 두 번째 사용자 멘션 2번 · 알림창 2번)',
  params: z.object({}),
  expected: null,
});

const FN_NOTISET_004 = defineCase({
  tcId: 'MDA-FN-NOTISET-004',
  name: '[푸시 알림] 화면 일시 중지 중 멘션 뒤 기기 알림 영역 진입 시 멘션 푸시 알림이 표시되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 알림 일시 중지 30분 켜짐; 일시 중지 중 두 번째 사용자가 일반 회원을 멘션한 공개 글 1건'],
  held: '보류 — 푸시 알림이 오지 않음 — 두 번째 사용자가 개인 멘션을 게시해도 알림창에 Mastodon 푸시가 없다 (해 본 것: 20261205080841549-푸시-멘션-알림창.json · 두 번째 사용자 멘션 2번 · 알림창 2번)',
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-056',
  name: '두 번째 사용자가 만든 반응으로 푸시를 받아 눌러 보고 버튼을 쓴다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_PUSH_003, UI_PUSH_002, UI_PUSH_003, UI_PUSH_004, UI_PUSH_005, UI_PUSH_006, FN_NOTISET_006, FN_NOTISET_004],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 나 = `@${사용자명(회원.아이디)}`;
  const 멘션 = 'QA MDA-TP-056 멘션';
  const 개인 = 'QA MDA-TP-056 개인';
  const 일시중지 = 'QA MDA-TP-056 일시 중지';
  const 설정 = new 알림설정화면(driver);

  const 멘션받기 = async (글: string, 범위: 'public' | 'direct' = 'public'): Promise<boolean> => {
    await 글올리기(둘째, `${나} ${글}`, { 공개범위: 범위 });
    await 키누르기(driver, '홈');
    return 푸시뜰때까지(driver, 글);
  };

  await test.cleanup('두 번째 사용자가 올린 QA MDA-TP-056 글 삭제', async () => {
    await 내글비우기(둘째, 'QA MDA-TP-056');
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_PUSH_003, async () => {
    await test.step('멘션 직후 기기 알림 영역 진입', async () => {
      const 떴다 = await 멘션받기(`${멘션} 하나`);
      await verify('[푸시 알림] 화면이 노출된다', (await 알림창글자들(driver)).length > 0, true, { blocker: true });
      await verify('기기에 멘션 푸시 알림이 표시된다', 떴다, true);
      await 알림창닫기(driver);
    });
  });

  await test.case(UI_PUSH_002, async () => {
    await test.step('멘션 푸시 알림 선택', async () => {
      const 떴다 = await 멘션받기(`${멘션} 둘`);
      await verify('[푸시 알림] 화면이 노출된다', 떴다, true, { blocker: true });
      await 푸시누르기(driver, `${멘션} 둘`);
      await verify('푸시에서 연 멘션 글 상세 화면으로 이동한다', await new 글상세화면(driver).떴나(), true);
    });
    await test.step('팔로우 푸시 알림 선택', async () => {
      await 키누르기(driver, '홈');
      await 푸시뜰때까지(driver, 사용자명(둘째.아이디));
      await 푸시누르기(driver, 사용자명(둘째.아이디));
      await verify('두 번째 사용자 [프로필] 화면으로 이동한다', await new 프로필화면(driver).떴나(), true);
    });
  });

  await test.case(UI_PUSH_003, async () => {
    await test.step('멘션 푸시 알림 펼치기', async () => {
      const 글 = `${멘션} 셋`;
      await verify('[푸시 알림] 화면이 노출된다', await 멘션받기(글), true, { blocker: true });
      await 푸시펼치기(driver, 글);
      const 버튼들 = await 푸시버튼글자들(driver, 글);
      await verify('푸시 알림에 [답장] 버튼이 노출된다', 버튼들.includes('답장'), true);
      await verify('푸시 알림에 [좋아요] 버튼이 노출된다', 버튼들.includes('좋아요'), true);
      await verify('푸시 알림에 [부스트] 버튼이 노출된다', 버튼들.includes('부스트'), true);
      await 알림창닫기(driver);
    });
  });

  await test.case(UI_PUSH_004, async () => {
    await test.step('개인 멘션 푸시 알림 펼치기', async () => {
      await verify('[푸시 알림] 화면이 노출된다', await 멘션받기(개인, 'direct'), true, { blocker: true });
      await 푸시펼치기(driver, 개인);
      await verify('푸시 알림에 [부스트] 버튼이 노출되지 않는다', (await 푸시버튼글자들(driver, 개인)).includes('부스트'), false);
      await 알림창닫기(driver);
    });
  });

  await test.case(UI_PUSH_005, async () => {
    await test.step('멘션 푸시 알림의 [좋아요] 버튼 선택', async () => {
      const 글 = `${멘션} 넷`;
      await verify('[푸시 알림] 화면이 노출된다', await 멘션받기(글), true, { blocker: true });
      await 푸시펼치기(driver, 글);
      const 좋아요순서 = (await 푸시버튼글자들(driver, 글)).indexOf('좋아요');
      await 푸시버튼누르기(driver, 글, 좋아요순서);
      await verify('푸시 알림 버튼이 "즐겨찾기된"으로 변경된다', (await 푸시버튼글자들(driver, 글)).includes('즐겨찾기된'), true);
    });
    await test.step('멘션 푸시 알림의 [부스트] 버튼 선택', async () => {
      const 글 = `${멘션} 넷`;
      const 부스트순서 = (await 푸시버튼글자들(driver, 글)).indexOf('부스트');
      await 푸시버튼누르기(driver, 글, 부스트순서);
      await verify('푸시 알림 버튼이 "부스트된"으로 변경된다', (await 푸시버튼글자들(driver, 글)).includes('부스트된'), true);
      await 알림창닫기(driver);
    });
  });

  await test.case(UI_PUSH_006, async () => {
    await test.step('멘션 4건 뒤 기기 알림 영역 진입', async () => {
      for (const 번 of [1, 2, 3]) await 글올리기(둘째, `${나} ${멘션} 묶음 ${String(번)}`);
      const 떴다 = await 멘션받기(`${멘션} 묶음 4`);
      await verify('[푸시 알림] 화면이 노출된다', 떴다, true, { blocker: true });
      await verify('푸시 알림이 "Mastodon" 요약 알림으로 묶여 표시된다', (await 알림창글자들(driver)).includes('Mastodon'), true);
      await 알림창닫기(driver);
    });
  });

  await test.case(FN_NOTISET_006, async () => {
    await test.step('인용 직후 기기 알림 영역 진입', async () => {
      await 키누르기(driver, '홈');
      const 떴다 = await 푸시뜰때까지(driver, '인용');
      await verify('[푸시 알림] 화면이 노출된다', (await 알림창글자들(driver)).length > 0, true, { blocker: true });
      await verify('인용 푸시 알림이 표시된다', 떴다, true);
      await 알림창닫기(driver);
    });
  });

  await test.case(FN_NOTISET_004, async () => {
    await test.step('일시 중지 중 멘션 뒤 기기 알림 영역 진입', async () => {
      await 홈으로(driver);
      await 설정.홈에서열기(회원.아이디);
      await 설정.일시중지스위치누르기();
      await 설정.창선택지누르기('30분');
      await verify('[알림] 설정 화면에 [모두 일시 중지]가 켜짐으로 표시된다', await 설정.일시중지켜졌나(), true, { blocker: true });
      const 떴다 = await 멘션받기(일시중지);
      await verify('멘션 푸시 알림이 표시되지 않는다', 떴다, false);
      await 알림창닫기(driver);
      await 홈으로(driver);
      await 설정.홈에서열기(회원.아이디);
      if (await 설정.일시중지켜졌나()) await 설정.일시중지스위치누르기();
    });
  });
});
