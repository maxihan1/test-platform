import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 앱다시켜기, 폰상태에서, 토스트글 } from '@platform/kit/parts';
import { z } from 'zod';

import { 꾸러미, 누르기 } from './helpers/app.helper.js';
import { 탭줄로돌아가기 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 알림제외조건창 } from './pages/notification-policy.page.js';
import { 알림화면 } from './pages/notifications.page.js';
import { 글메뉴 } from './pages/status-menu.page.js';

const UI_NOTI_022 = defineCase({
  tcId: 'MDA-UI-NOTI-022',
  name: '[내가 팔로우하지 않는 사람들] 체크박스가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 알림 정책 불러오기 완료'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const FN_NOTI_017 = defineCase({
  tcId: 'MDA-FN-NOTI-017',
  name: '[알림 제외 조건] 화면 [알림 제외 조건…] 창 맨 아래로 스크롤 시 "Admin notifications" 구간이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 운영 권한이 없는 일반 회원'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_NOTI_013 = defineCase({
  tcId: 'MDA-FN-NOTI-013',
  name: '[알림 제외 조건] 화면 [새로운 계정] 조건이 무시인 상태로 [알림 제외 조건…] 창 진입 시 [새로운 계정] 체크박스가 체크 상태로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 서버 알림 정책의 [새로운 계정] 조건 무시'],
  params: z.object({}),
  expected: null,
});

const FN_NOTI_014 = defineCase({
  tcId: 'MDA-FN-NOTI-014',
  name: '[알림 제외 조건] 화면 [새로운 계정] 조건이 허용인 상태로 [알림 제외 조건…] 창 진입 시 [새로운 계정] 체크박스가 체크 해제 상태로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 서버 알림 정책의 [새로운 계정] 조건 허용'],
  params: z.object({}),
  expected: null,
});

const FN_NOTI_015 = defineCase({
  tcId: 'MDA-FN-NOTI-015',
  name: '[알림 제외 조건] 화면 [새로운 계정] 체크 후 [저장] 버튼 선택 시 [새로운 계정] 조건의 서버 값이 "필터"로 변경된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 서버 알림 정책의 [새로운 계정] 조건 허용', '일반 회원 로그인 상태; 서버 알림 정책의 [요청하지 않은 개인 멘션] 조건 필터'],
  params: z.object({}),
  expected: null,
});

const FN_STORE_003 = defineCase({
  tcId: 'MDA-FN-STORE-003',
  name: '[알림 제외 조건] 화면 웹에서 바꾼 뒤 [알림 제외 조건…] 창 진입 시 [나를 팔로우하지 않는 사람들] 체크박스가 체크 상태로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 웹에서 [나를 팔로우하지 않는 사람들] 조건을 필터로 바꾼 상태'],
  held: '보류 — 다른 앱 로그인 — 웹에서 알림 정책을 변경하려면 Chrome 웹 로그인을 해야 하고, 알림 정책을 변경하는 API 도우미도 없다',
  params: z.object({}),
  expected: null,
});

const UI_NOTI_003 = defineCase({
  tcId: 'MDA-UI-NOTI-003',
  name: '[알림] 메뉴에 [알림 제외 조건…] 항목이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 알림 정책 불러오기 완료'],
  params: z.object({}),
  expected: null,
});

const UI_NOTI_021 = defineCase({
  tcId: 'MDA-UI-NOTI-021',
  name: '창 제목 "알림 제외 조건…"이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [알림 제외 조건…] 창'],
  params: z.object({}),
  expected: null,
});

const FN_NOTI_005 = defineCase({
  tcId: 'MDA-FN-NOTI-005',
  name: '[알림 제외 조건] 화면 [저장] 버튼 빠르게 두 번 선택 시 [새로운 계정] 조건의 서버 값이 "필터"로 저장된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [알림 제외 조건…] 창에서 [새로운 계정] 체크'],
  techniques: ['오류 추정'],
  params: z.object({}),
  expected: null,
});

const FN_NOTI_006 = defineCase({
  tcId: 'MDA-FN-NOTI-006',
  name: '[알림 제외 조건] 화면 통신 끊긴 상태에서 [저장] 버튼 선택 시 앱이 종료되지 않고 끊김 안내가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [알림 제외 조건…] 창에서 [새로운 계정] 체크'],
  techniques: ['오류 추정'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-049',
  name: '알림 제외 조건 창을 열어 조건과 체크 상태를 보고 바꿔서 저장한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_NOTI_022, FN_NOTI_017, FN_NOTI_013, FN_NOTI_014, FN_NOTI_015, UI_NOTI_003, UI_NOTI_021, FN_NOTI_005, FN_NOTI_006, FN_STORE_003],
});

test(procedure, async ({ driver, params }) => {
  계정꺼내기(params.loginId, params.loginPassword);
  const 알림 = new 알림화면(driver);
  const 창 = new 알림제외조건창(driver);
  const 새계정 = '새로운 계정';
  const 개인멘션 = '요청하지 않은 개인 멘션';
  const 서버값 = (체크: boolean): string => (체크 ? '필터' : '허용');

  const 창열기 = async (): Promise<void> => {
    await 탭줄로돌아가기(driver);
    await 알림.열기();
    await 알림.제외조건누르기();
  };
  const 새계정맞춰저장 = async (체크: boolean): Promise<void> => {
    await 창열기();
    try {
      if ((await 창.체크됐나(새계정)) !== 체크) await 창.조건누르기(새계정);
      await 창.저장누르기();
    } catch (err) {
      if (!(await 창.닫혔나(1_000))) await driver.back();
      throw err;
    }
  };

  const 조건맞추기 = async (이름: string, 체크: boolean): Promise<void> => {
    if ((await 창.체크됐나(이름)) !== 체크) await 창.조건누르기(이름);
  };
  const 다시켜서창열기 = async (): Promise<void> => {
    await 앱다시켜기(driver, 꾸러미);
    await 홈에들어가기(driver);
    await 창열기();
  };

  await test.cleanup('[알림 제외 조건…] 창의 [새로운 계정] 조건을 체크 해제로 저장', async () => {
    await 새계정맞춰저장(false);
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_NOTI_022, async () => {
    await test.step('[알림] 메뉴의 [알림 제외 조건…] 선택', async () => {
      await 창열기();
      await verify('[알림 제외 조건] 화면이 노출된다', await 창.떴나(), true, { blocker: true });
      const 부제 = await 창.조건부제들();
      await verify('[내가 팔로우하지 않는 사람들] 체크박스가 노출된다', await 창.조건보이나('내가 팔로우하지 않는 사람들'), true);
      await verify('"내가 직접 승인하지 않는 한" 부제가 노출된다', 부제.includes('내가 직접 승인하지 않는 한'), true);
      await verify('[나를 팔로우하지 않는 사람들] 체크박스가 노출된다', await 창.조건보이나('나를 팔로우하지 않는 사람들'), true);
      await verify('"나를 팔로우한 지 3일 이하인 사람 포함" 부제가 노출된다', 부제.includes('나를 팔로우한 지 3일 이하인 사람 포함'), true);
      await verify('[새로운 계정] 체크박스가 노출된다', await 창.조건보이나(새계정), true);
      await verify('"지난 30일 사이에 가입함" 부제가 노출된다', 부제.includes('지난 30일 사이에 가입함'), true);
      await verify('[요청하지 않은 개인 멘션] 체크박스가 노출된다', await 창.조건보이나('요청하지 않은 개인 멘션'), true);
      await verify('"내가 남긴 멘션에 단 답글이거나 내가 팔로우한 것이 아닌 이상 필터링됩니다" 부제가 노출된다', 부제.includes('내가 남긴 멘션에 단 답글이거나 내가 팔로우한 것이 아닌 이상 필터링됩니다'), true);
      await verify('[저장] 버튼이 노출된다', await 창.저장버튼보이나(), true);
      await driver.back();
    });
  });

  await test.case(FN_NOTI_017, async () => {
    await test.step('[알림 제외 조건…] 창 맨 아래로 스크롤', async () => {
      await 창열기();
      await verify('[알림 제외 조건] 화면이 노출된다', await 창.떴나(), true, { blocker: true });
      await 창.아래로굴리기();
      await verify('"Admin notifications" 구간이 노출되지 않는다', (await 창.창글자들()).some((글) => 글.includes('Admin notifications')), false);
      await driver.back();
    });
  });

  await test.case(FN_NOTI_013, async () => {
    await test.step('[새로운 계정] 조건이 무시인 상태로 [알림 제외 조건…] 창 진입', async () => {
      await 새계정맞춰저장(true);
      await 창열기();
      await verify('[알림 제외 조건] 화면이 노출된다', await 창.떴나(), true, { blocker: true });
      await verify('[새로운 계정] 체크박스가 체크 상태로 표시된다', await 창.체크됐나(새계정), true);
      await driver.back();
    });
  });

  await test.case(FN_NOTI_014, async () => {
    await test.step('[새로운 계정] 조건이 허용인 상태로 [알림 제외 조건…] 창 진입', async () => {
      await 새계정맞춰저장(false);
      await 창열기();
      await verify('[알림 제외 조건] 화면이 노출된다', await 창.떴나(), true, { blocker: true });
      await verify('[새로운 계정] 체크박스가 체크 해제 상태로 표시된다', await 창.체크됐나(새계정), false);
      await driver.back();
    });
  });

  await test.case(FN_NOTI_015, async () => {
    await test.step('[새로운 계정] 허용 · [요청하지 않은 개인 멘션] 필터 상태로 저장', async () => {
      await 창열기();
      await verify('[알림 제외 조건] 화면이 노출된다', await 창.떴나(), true, { blocker: true });
      await 조건맞추기(새계정, false);
      await 조건맞추기(개인멘션, true);
      await 창.저장누르기();
    });
    await test.step('[새로운 계정] 체크 후 [저장] 버튼 선택', async () => {
      await 창열기();
      await 창.조건누르기(새계정);
      await 창.저장누르기();
      await 다시켜서창열기();
      await verify('[새로운 계정] 조건의 서버 값이 "필터"로 변경된다', 서버값(await 창.체크됐나(새계정)), '필터');
      await driver.back();
    });
    await test.step('[요청하지 않은 개인 멘션] 체크 해제 후 [저장] 버튼 선택', async () => {
      await 창열기();
      await 창.조건누르기(개인멘션);
      await 창.저장누르기();
      await 다시켜서창열기();
      await verify('[요청하지 않은 개인 멘션] 조건의 서버 값이 "허용"으로 변경된다', 서버값(await 창.체크됐나(개인멘션)), '허용');
      await 조건맞추기(새계정, false);
      await 조건맞추기(개인멘션, true);
      await 창.저장누르기();
    });
  });

  await test.case(UI_NOTI_003, async () => {
    await test.step('알림 정책을 불러온 뒤 [알림] 메뉴 진입', async () => {
      await 탭줄로돌아가기(driver);
      await 알림.열기();
      await verify('[알림] 화면이 노출된다', await 알림.떴나(), true, { blocker: true });
      await verify('[알림] 메뉴에 [알림 제외 조건…] 항목이 노출된다', await 알림.제외조건버튼보이나(), true);
    });
  });

  await test.case(UI_NOTI_021, async () => {
    await test.step('[알림 제외 조건…] 창 맨 위로 스크롤', async () => {
      await 창열기();
      await verify('[알림 제외 조건] 화면이 노출된다', await 창.떴나(), true, { blocker: true });
      await 창.위로굴리기();
      await verify('창 제목 "알림 제외 조건…"이 노출된다', await 창.제목읽기(), '알림 제외 조건…');
      await driver.back();
    });
  });

  await test.case(FN_NOTI_005, async () => {
    await test.step('[저장] 버튼 빠르게 두 번 선택', async () => {
      await 창열기();
      await verify('[알림 제외 조건] 화면이 노출된다', await 창.떴나(), true, { blocker: true });
      await 조건맞추기(새계정, true);
      await 창.저장두번누르기();
      await 다시켜서창열기();
      await verify('[새로운 계정] 조건의 서버 값이 "필터"로 저장된다', 서버값(await 창.체크됐나(새계정)), '필터');
      await 조건맞추기(새계정, false);
      await 창.저장누르기();
    });
  });

  await test.case(FN_NOTI_006, async () => {
    await test.step('통신 끊긴 상태에서 [저장] 버튼 선택', async () => {
      await 창열기();
      await verify('[알림 제외 조건] 화면이 노출된다', await 창.떴나(), true, { blocker: true });
      if (!(await 창.체크됐나(새계정))) await 창.조건누르기(새계정);
      await 폰상태에서(driver, { 네트워크: '끊김' }, async () => {
        await 누르기(driver, 알림제외조건창.저장버튼);
        const 토스트 = await 토스트글(driver, '//android.widget.Toast', 10_000);
        const 오류창 = await new 글메뉴(driver).확인창떴나(3_000);
        await verify('앱이 종료되지 않고 끊김 안내가 노출된다', (await driver.getCurrentPackage()) === 꾸러미 && (토스트 !== '' || 오류창), true);
      });
      await 탭줄로돌아가기(driver);
      await 새계정맞춰저장(false);
    });
  });
  await test.case(FN_STORE_003, async () => {
    await test.step('웹에서 바꾼 뒤 [알림 제외 조건…] 창 진입', async () => {
      await 창열기();
      await verify('[알림 제외 조건] 화면이 노출된다', await 창.떴나(), true, { blocker: true });
      await verify('[나를 팔로우하지 않는 사람들] 체크박스가 체크 상태로 표시된다', await 창.체크됐나('나를 팔로우하지 않는 사람들'), true);
      await driver.back();
    });
  });

});
