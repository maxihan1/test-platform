import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 권한상태에서, 권한창답하기, 뒤로보냈다오기, 폰상태에서 } from '@platform/kit/parts';
import { z } from 'zod';

import { 하단탭 } from './components/tabbar.component.js';
import { 끊김안내닫기, 끊김안내떴나, 발견설정켜두기, 진행창글읽기, 첫사용프로필설정열기, 프라이버시설정열기, 홈한번만떴나, 확인창보이나 } from './helpers/signup.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 서버검색포함, 서버발견허용 } from './helpers/mastodon-api.helper.js';
import { 사진선택기떴나 } from './helpers/picker.helper.js';
import { 권한창떴나 } from './helpers/push.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 프로필설정화면 } from './pages/onboarding-profile.page.js';
import { 프로필화면 } from './pages/profile.page.js';

const FN_ONBOARD_018 = defineCase({
  tcId: 'MDA-FN-ONBOARD-018',
  name: '[프로필 설정] 화면 이름 입력칸에 "QA 신규" 입력 후 [다음] 버튼 선택 시 [홈] 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['가입 직후 계정 로그인 상태; [프로필 설정] 화면'],
  params: z.object({
    loginId: z.string().describe('가입 직후 계정 아이디').optional().meta({ secret: true, account: '가입 직후 계정' }),
    loginPassword: z.string().describe('가입 직후 계정 비밀번호').optional().meta({ secret: true, account: '가입 직후 계정' }),
    이름: z.string().min(1).max(30).describe('넣을 이름 — 30자까지').default('QA 신규'),
  }),
  expected: null,
});

const FN_ONBOARD_022 = defineCase({
  tcId: 'MDA-FN-ONBOARD-022',
  name: '[프로필 설정] 화면 발견 가능 스위치 끈 뒤 [다음] 버튼 선택 시 가입 직후 계정의 탐색 노출 설정이 꺼짐으로 조회된다',
  platforms: ['android'],
  precondition: ['가입 직후 계정 로그인 상태; [프로필 설정] 화면'],
  held: '보류 — 디바이스 실행 내내 Fail([홈] 화면 설정 아이콘이 안 보인다) (해 본 것: 20261206100501710-첫사용-안내.json · 모두 팔로우 직후 진행 창 1번 · 헤더 이미지 권한 창 1번 · 통신 끊고 다음 1번 · 다음으로 홈 간 뒤 설정 아이콘 1번)',
  params: z.object({}),
  expected: null,
});

const FN_ONBOARD_021 = defineCase({
  tcId: 'MDA-FN-ONBOARD-021',
  name: '[프로필 설정] 화면 [프로필 설정] 화면 [다음] 버튼 선택 시 "저장 중…" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['가입 직후 계정 로그인 상태; [프로필 설정] 화면'],
  params: z.object({}),
  expected: null,
});

const FN_ONBOARD_012 = defineCase({
  tcId: 'MDA-FN-ONBOARD-012',
  name: '[프로필 설정] 화면 이름 입력칸에 "QA 뒤로" 입력 후 기기 뒤로 가기 선택 시 입력한 이름을 버릴지 묻는 창이 노출된다',
  platforms: ['android'],
  precondition: ['가입 직후 계정 로그인 상태; [프로필 설정] 화면'],
  techniques: ['오류 추정'],
  params: z.object({}),
  expected: null,
});

const FN_ONBOARD_013 = defineCase({
  tcId: 'MDA-FN-ONBOARD-013',
  name: '[프로필 설정] 화면 이름 입력칸에 "QA 내림" 입력 후 앱을 5초 내렸다 올리기 시 [프로필 설정] 화면 이름 입력칸에 "QA 내림" 이 남아 있다',
  platforms: ['android'],
  precondition: ['가입 직후 계정 로그인 상태; [프로필 설정] 화면'],
  techniques: ['오류 추정'],
  params: z.object({}),
  expected: null,
});

const FN_ONBOARD_019 = defineCase({
  tcId: 'MDA-FN-ONBOARD-019',
  name: '[프로필 설정] 화면 [프로필 설정] 화면 [다음] 버튼 빠르게 두 번 선택 시 [홈] 화면이 1번만 노출된다',
  platforms: ['android'],
  precondition: ['가입 직후 계정 로그인 상태; [프로필 설정] 화면'],
  techniques: ['오류 추정'],
  params: z.object({}),
  expected: null,
});

const FN_ONBOARD_020 = defineCase({
  tcId: 'MDA-FN-ONBOARD-020',
  name: '[프로필 설정] 화면 통신 끊긴 채 [프로필 설정] 화면 [다음] 버튼 선택 시 통신 끊김 안내가 노출된다',
  platforms: ['android'],
  precondition: ['가입 직후 계정 로그인 상태; [프로필 설정] 화면'],
  held: '보류 — 디바이스 실행 내내 Fail(통신 끊김 안내가 노출된다) (해 본 것: 20261206100501710-첫사용-안내.json · 모두 팔로우 직후 진행 창 1번 · 헤더 이미지 권한 창 1번 · 통신 끊고 다음 1번 · 다음으로 홈 간 뒤 설정 아이콘 1번)',
  techniques: ['오류 추정'],
  params: z.object({}),
  expected: null,
});

const FN_ONBOARD_016 = defineCase({
  tcId: 'MDA-FN-ONBOARD-016',
  name: '[프로필 설정] 화면 [헤더 이미지] 항목 선택 시 이미지를 처음 고를 때 사진 권한 창이 노출된다',
  platforms: ['android'],
  precondition: ['가입 직후 계정 로그인 상태; [프로필 설정] 화면; 사진 권한 뺀 상태'],
  held: '보류 — 디바이스 실행 내내 Fail(이미지를 처음 선택할 때 사진 권한 창이 노출된다) (해 본 것: 20261206100501710-첫사용-안내.json · 모두 팔로우 직후 진행 창 1번 · 헤더 이미지 권한 창 1번 · 통신 끊고 다음 1번 · 다음으로 홈 간 뒤 설정 아이콘 1번)',
  techniques: ['오류 추정'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-119',
  name: '첫 사용 안내 프로필 설정에 값을 넣고 저장해 홈으로 간다',
  platforms: ['android'],
  precondition: ['가입 직후 계정 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  cases: [FN_ONBOARD_018, FN_ONBOARD_021, FN_ONBOARD_012, FN_ONBOARD_013, FN_ONBOARD_019, FN_ONBOARD_022, FN_ONBOARD_020, FN_ONBOARD_016],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 프로필설정 = new 프로필설정화면(driver);

  await test.cleanup('발견 설정 두 스위치 켜 두기(서버 값이 이미 켜져 있으면 화면은 열지 않는다)', async () => {
    if (!(await 서버발견허용(회원)) || !(await 서버검색포함(회원))) await 발견설정켜두기(driver, 회원.아이디);
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_ONBOARD_018, async ({ params: 입력 }) => {
    await test.step('이름 입력칸에 "QA 신규" 입력 후 [다음] 버튼 선택', async () => {
      await 첫사용프로필설정열기(driver);
      await verify('[프로필 설정] 화면이 노출된다', await 프로필설정.떴나(), true, { blocker: true });
      await 프로필설정.이름적기(입력.이름);
      await 프로필설정.다음누르기();
      await verify('[홈] 화면으로 이동한다', await new 하단탭(driver).보이나('홈', 30_000), true);
      const 프로필 = new 프로필화면(driver);
      await 프로필.내프로필열기();
      await verify('내 프로필에 이름 "QA 신규" 가 표시된다', await 프로필.표시이름읽기(), 입력.이름);
      await new 하단탭(driver).누르기('홈');
    });
  });

  await test.case(FN_ONBOARD_021, async () => {
    await test.step('[프로필 설정] 화면 [다음] 버튼 선택', async () => {
      await 첫사용프로필설정열기(driver);
      await verify('[프로필 설정] 화면이 노출된다', await 프로필설정.떴나(), true, { blocker: true });
      await 프로필설정.다음누르기();
      await verify('"저장 중…" 문구가 노출된다', await 진행창글읽기(driver), '저장 중…');
    });
  });

  await test.case(FN_ONBOARD_012, async () => {
    await test.step('이름 입력칸에 "QA 뒤로" 입력 후 기기 뒤로 가기 선택', async () => {
      await 첫사용프로필설정열기(driver);
      await verify('[프로필 설정] 화면이 노출된다', await 프로필설정.떴나(), true, { blocker: true });
      await 프로필설정.이름적기('QA 뒤로');
      await driver.back();
      const 물었다 = await 확인창보이나(driver, 5_000);
      await verify('입력한 이름을 버릴지 묻는 창이 노출된다', 물었다, true);
      if (물었다) await driver.back();
    });
  });

  await test.case(FN_ONBOARD_013, async () => {
    await test.step('이름 입력칸에 "QA 내림" 입력 후 앱을 5초 내렸다 올리기', async () => {
      await 첫사용프로필설정열기(driver);
      await verify('[프로필 설정] 화면이 노출된다', await 프로필설정.떴나(), true, { blocker: true });
      await 프로필설정.이름적기('QA 내림');
      await 뒤로보냈다오기(driver, 5);
      await 프로필설정.떴나();
      await verify('[프로필 설정] 화면 이름 입력칸에 "QA 내림" 이 남아 있다', await 프로필설정.이름읽기(), 'QA 내림');
    });
  });

  await test.case(FN_ONBOARD_019, async () => {
    await test.step('[프로필 설정] 화면 [다음] 버튼 빠르게 두 번 선택', async () => {
      await 첫사용프로필설정열기(driver);
      await verify('[프로필 설정] 화면이 노출된다', await 프로필설정.떴나(), true, { blocker: true });
      await 프로필설정.다음두번누르기();
      await verify('[홈] 화면이 1번만 노출된다', await 홈한번만떴나(driver), true);
    });
  });

  await test.case(FN_ONBOARD_022, async () => {
    await test.step('발견 가능 스위치 끈 뒤 [다음] 버튼 선택', async () => {
      await 첫사용프로필설정열기(driver);
      await verify('[프로필 설정] 화면이 노출된다', await 프로필설정.떴나(), true, { blocker: true });
      if (await 프로필설정.발견켜졌나()) await 프로필설정.발견스위치누르기();
      if (await 확인창보이나(driver)) await driver.back();
      await 프로필설정.다음눌러홈으로();
      const 프라이버시 = await 프라이버시설정열기(driver, 회원.아이디);
      await verify('가입 직후 계정의 탐색 노출 설정이 꺼짐으로 조회된다', await 프라이버시.스위치켜졌나('탐색 알고리즘에서 프로필과 게시물 우선 노출'), false);
      await verify('가입 직후 계정의 검색 포함 설정이 꺼짐으로 조회된다', await 프라이버시.스위치켜졌나('공개 게시물을 검색 결과에 포함시키기'), false);
    });
  });

  await test.case(FN_ONBOARD_020, async () => {
    await test.step('통신 끊긴 채 [프로필 설정] 화면 [다음] 버튼 선택', async () => {
      await 첫사용프로필설정열기(driver);
      await verify('[프로필 설정] 화면이 노출된다', await 프로필설정.떴나(), true, { blocker: true });
      await 폰상태에서(driver, { 네트워크: '끊김' }, async () => {
        await 프로필설정.다음누르기();
        await verify('통신 끊김 안내가 노출된다', await 끊김안내떴나(driver), true);
      });
      await 끊김안내닫기(driver);
      if (await 프로필설정.떴나(5_000)) await 프로필설정.다음누르기();
      await verify('다시 연결된 뒤 프로필 저장이 1번만 반영된다', await 홈한번만떴나(driver), true);
    });
  });

  await test.case(FN_ONBOARD_016, async () => {
    await 권한상태에서(driver, { 뺀다: ['android.permission.READ_MEDIA_IMAGES'] }, async () => {
      await test.step('[헤더 이미지] 항목 선택', async () => {
        await 첫사용프로필설정열기(driver);
        await verify('[프로필 설정] 화면이 노출된다', await 프로필설정.떴나(), true, { blocker: true });
        await 프로필설정.헤더이미지누르기();
        const 권한창 = await 권한창떴나(driver, 10_000);
        await verify('이미지를 처음 고를 때 사진 권한 창이 노출된다', 권한창, true);
        if (권한창) await 권한창답하기(driver, '거부');
        else if (await 사진선택기떴나(driver, 3_000)) await driver.back();
      });
      await test.step('사진 권한 거부 후 [헤더 이미지] 항목 다시 선택', async () => {
        await 첫사용프로필설정열기(driver);
        await 프로필설정.헤더이미지누르기();
        const 안내 = await 확인창보이나(driver, 10_000);
        await verify('사진 권한이 필요한 이유 안내가 노출된다', 안내, true);
        if (안내) await driver.back();
        else if (await 사진선택기떴나(driver, 3_000)) await driver.back();
      });
    });
  });
});
