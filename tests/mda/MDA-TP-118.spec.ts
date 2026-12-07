import { defineCase, defineProcedure, test, verify, 폰에파일넣기 } from '@platform/kit';
import { 권한상태에서, 권한창답하기 } from '@platform/kit/parts';
import { z } from 'zod';

import { 서버창글들, 앱다시켜홈으로, 첫사용안내열기, 첫사용프로필설정열기 } from './helpers/signup.helper.js';
import { 목록글자수, 목록앞글자수 } from './helpers/onboarding.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 사진선택기떴나 } from './helpers/picker.helper.js';
import { 사진선택기에서새사진고르기 } from './helpers/compose.helper.js';
import { 권한창떴나 } from './helpers/push.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈으로 } from './helpers/timeline.helper.js';
import { 홈피드꾸미기화면 } from './pages/onboarding-follow.page.js';
import { 프로필설정화면 } from './pages/onboarding-profile.page.js';
import { 프로필화면 } from './pages/profile.page.js';

const UI_ONBOARD_004 = defineCase({
  tcId: 'MDA-UI-ONBOARD-004',
  name: '"내게 맞는 홈 피드 꾸미기" 제목이 노출된다',
  platforms: ['android'],
  precondition: ['가입 직후 계정 로그인 상태; [내게 맞는 홈 피드 꾸미기] 화면'],
  params: z.object({
    loginId: z.string().describe('가입 직후 계정 아이디').optional().meta({ secret: true, account: '가입 직후 계정' }),
    loginPassword: z.string().describe('가입 직후 계정 비밀번호').optional().meta({ secret: true, account: '가입 직후 계정' }),
  }),
  expected: null,
});

const UI_ONBOARD_005 = defineCase({
  tcId: 'MDA-UI-ONBOARD-005',
  name: '"홈 피드를 직접 큐레이팅합니다. 더 많은 사람을 팔로우할수록, 홈 피드가 더 활발해지고 흥미로워질 거에요." 문구가 노출된다',
  platforms: ['android'],
  precondition: ['가입 직후 계정 로그인 상태; [내게 맞는 홈 피드 꾸미기] 화면'],
  params: z.object({}),
  expected: null,
});

const FN_ONBOARD_011 = defineCase({
  tcId: 'MDA-FN-ONBOARD-011',
  name: '[내게 맞는 홈 피드 꾸미기] 화면 [내게 맞는 홈 피드 꾸미기] 화면 [다음] 버튼 선택 시 [프로필 설정] 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['가입 직후 계정 로그인 상태; [내게 맞는 홈 피드 꾸미기] 화면'],
  params: z.object({}),
  expected: null,
});

const UI_ONBOARD_008 = defineCase({
  tcId: 'MDA-UI-ONBOARD-008',
  name: '"프로필 설정" 제목이 노출된다',
  platforms: ['android'],
  precondition: ['가입 직후 계정 로그인 상태; [프로필 설정] 화면'],
  params: z.object({}),
  expected: null,
});

const UI_ONBOARD_009 = defineCase({
  tcId: 'MDA-UI-ONBOARD-009',
  name: '"나중에 언제든지 프로필 탭에서 완성할 수 있습니다." 문구가 노출된다',
  platforms: ['android'],
  precondition: ['가입 직후 계정 로그인 상태; [프로필 설정] 화면'],
  params: z.object({}),
  expected: null,
});

const UI_ONBOARD_010 = defineCase({
  tcId: 'MDA-UI-ONBOARD-010',
  name: '[내 프로필을 발견 가능하도록 설정] 스위치가 켜짐 상태로 표시된다',
  platforms: ['android'],
  precondition: ['가입 직후 계정 로그인 상태; [프로필 설정] 화면'],
  params: z.object({}),
  expected: null,
});

const FN_ONBOARD_017 = defineCase({
  tcId: 'MDA-FN-ONBOARD-017',
  name: '[프로필 설정] 화면 [내 프로필을 발견 가능하도록 설정] 스위치 선택 시 "발견 용이성" 설명 창이 노출된다',
  platforms: ['android'],
  precondition: ['가입 직후 계정 로그인 상태; [프로필 설정] 화면'],
  params: z.object({}),
  expected: null,
});

const FN_ONBOARD_015 = defineCase({
  tcId: 'MDA-FN-ONBOARD-015',
  name: '[프로필 설정] 화면 [프로필 이미지] 항목 선택 시 사진을 고르는 다른 길이나 권한 안내가 노출된다',
  platforms: ['android'],
  precondition: ['가입 직후 계정 로그인 상태; [프로필 설정] 화면; 사진 권한 뺀 상태'],
  techniques: ['오류 추정'],
  params: z.object({}),
  expected: null,
});

const UI_ONBOARD_006 = defineCase({
  tcId: 'MDA-UI-ONBOARD-006',
  name: '추천 계정 줄마다 [팔로우] 버튼이 노출된다',
  platforms: ['android'],
  precondition: ['가입 직후 계정 로그인 상태; [내게 맞는 홈 피드 꾸미기] 화면'],
  held: '보류 — 추천 계정 없음 — 서버가 추천 계정을 한 명도 보내지 않는다 (해 본 것: 20261205105555816-둘러보기추천사람.json · 둘러보기 추천 탭 확인 1번)',
  params: z.object({}),
  expected: null,
});

const FN_ONBOARD_014 = defineCase({
  tcId: 'MDA-FN-ONBOARD-014',
  name: '[프로필 설정] 화면 [프로필 이미지] 선택 후 갤러리 사진 1장 선택 시 "이동 및 확장" 문구와 [선택] 버튼이 노출된다',
  platforms: ['android'],
  precondition: ['가입 직후 계정 로그인 상태; [프로필 설정] 화면; 기기 갤러리에 사진 1장 이상'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-118',
  name: '디버그 설정에서 첫 사용 안내를 열어 팔로우 추천을 건너뛰고 프로필 설정 화면을 본다',
  platforms: ['android'],
  precondition: ['가입 직후 계정 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  cases: [UI_ONBOARD_004, UI_ONBOARD_005, FN_ONBOARD_011, UI_ONBOARD_008, UI_ONBOARD_009, UI_ONBOARD_010, FN_ONBOARD_017, FN_ONBOARD_014, FN_ONBOARD_015, UI_ONBOARD_006],
});

test(procedure, async ({ driver }) => {
  const 꾸미기 = new 홈피드꾸미기화면(driver);
  const 프로필설정 = new 프로필설정화면(driver);

  await test.cleanup('치울 것 없음 — 프로필 설정 화면에서 저장하지 않는다', async () => undefined);

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_ONBOARD_004, async () => {
    await test.step('[내게 맞는 홈 피드 꾸미기] 화면 진입', async () => {
      await 첫사용안내열기(driver);
      await verify('[내게 맞는 홈 피드 꾸미기] 화면이 노출된다', await 꾸미기.떴나(), true, { blocker: true });
      await verify('"내게 맞는 홈 피드 꾸미기" 제목이 노출된다', await 꾸미기.제목읽기(), '내게 맞는 홈 피드 꾸미기');
    });
  });

  await test.case(UI_ONBOARD_005, async () => {
    await test.step('[내게 맞는 홈 피드 꾸미기] 화면 안내 영역 진입', async () => {
      await 첫사용안내열기(driver);
      await verify('[내게 맞는 홈 피드 꾸미기] 화면이 노출된다', await 꾸미기.떴나(), true, { blocker: true });
      await verify(
        '"홈 피드를 직접 큐레이팅합니다. 더 많은 사람을 팔로우할수록, 홈 피드가 더 활발해지고 흥미로워질 거에요." 문구가 노출된다',
        await 꾸미기.안내읽기(),
        '홈 피드를 직접 큐레이팅합니다. 더 많은 사람을 팔로우할수록, 홈 피드가 더 활발해지고 흥미로워질 거에요.',
      );
    });
  });

  await test.case(FN_ONBOARD_011, async () => {
    await test.step('[내게 맞는 홈 피드 꾸미기] 화면 [다음] 버튼 선택', async () => {
      await 첫사용안내열기(driver);
      await verify('[내게 맞는 홈 피드 꾸미기] 화면이 노출된다', await 꾸미기.떴나(), true, { blocker: true });
      await 꾸미기.다음누르기();
      await verify('[프로필 설정] 화면으로 이동한다', await 프로필설정.떴나(), true);
      await 앱다시켜홈으로(driver);
      const 프로필 = new 프로필화면(driver);
      await 프로필.내프로필열기();
      await verify('가입 직후 계정의 팔로우 수가 0으로 유지된다', await 프로필.팔로잉수읽기(), 0);
      await 홈으로(driver);
    });
  });

  await test.case(UI_ONBOARD_008, async () => {
    await test.step('[프로필 설정] 화면 진입', async () => {
      await 첫사용프로필설정열기(driver);
      await verify('[프로필 설정] 화면이 노출된다', await 프로필설정.떴나(), true, { blocker: true });
      await verify('"프로필 설정" 제목이 노출된다', await 프로필설정.제목읽기(), '프로필 설정');
    });
  });

  await test.case(UI_ONBOARD_009, async () => {
    await test.step('[프로필 설정] 화면 항목 목록 진입', async () => {
      await 첫사용프로필설정열기(driver);
      await verify('[프로필 설정] 화면이 노출된다', await 프로필설정.떴나(), true, { blocker: true });
      await verify('"나중에 언제든지 프로필 탭에서 완성할 수 있습니다." 문구가 노출된다', await 프로필설정.안내읽기(), '나중에 언제든지 프로필 탭에서 완성할 수 있습니다.');
      await verify('[헤더 이미지] 항목이 노출된다', await 프로필설정.헤더이미지보이나(), true);
      await verify('[프로필 이미지] 항목이 노출된다', await 프로필설정.프로필이미지보이나(), true);
      await verify('[이름] 입력칸이 노출된다', await 프로필설정.이름칸보이나(), true);
      await verify('[자기소개] 입력칸이 노출된다', await 프로필설정.자기소개칸보이나(), true);
      await verify('[내 프로필을 발견 가능하도록 설정] 스위치가 노출된다', await 프로필설정.발견스위치보이나(), true);
    });
  });

  await test.case(UI_ONBOARD_010, async () => {
    await test.step('[프로필 설정] 화면 스위치 영역 진입', async () => {
      await 첫사용프로필설정열기(driver);
      await verify('[프로필 설정] 화면이 노출된다', await 프로필설정.떴나(), true, { blocker: true });
      await verify('[내 프로필을 발견 가능하도록 설정] 스위치가 켜짐 상태로 표시된다', await 프로필설정.발견켜졌나(), true);
    });
  });

  await test.case(FN_ONBOARD_017, async () => {
    await test.step('[내 프로필을 발견 가능하도록 설정] 스위치 선택', async () => {
      await 첫사용프로필설정열기(driver);
      await verify('[프로필 설정] 화면이 노출된다', await 프로필설정.떴나(), true, { blocker: true });
      await 프로필설정.발견스위치누르기();
      const 창글 = await 서버창글들(driver, 10_000);
      await verify('"발견 용이성" 설명 창이 노출된다', 창글.some((글) => 글.includes('발견 용이성')), true);
      if (창글.length > 0) await driver.back();
    });
  });

  await test.case(FN_ONBOARD_014, async () => {
    const 사진 = await 폰에파일넣기(driver, '사진');
    try {
      await test.step('[프로필 이미지] 선택 후 갤러리 사진 1장 선택', async () => {
        await 첫사용프로필설정열기(driver);
        await verify('[프로필 설정] 화면이 노출된다', await 프로필설정.떴나(), true, { blocker: true });
        await 프로필설정.프로필이미지누르기();
        await verify('시스템 사진 선택기가 노출된다', await 사진선택기떴나(driver), true, { blocker: true });
        await 사진선택기에서새사진고르기(driver);
        await verify('"이동 및 확장" 문구가 노출된다', await 프로필설정.자르기제목읽기(), '이동 및 확장');
        await verify('[선택] 버튼이 노출된다', await 프로필설정.자르기선택보이나(), true);
        await 프로필설정.자르기뒤로누르기();
      });
    } finally {
      await 사진.지우기();
    }
  });

  await test.case(FN_ONBOARD_015, async () => {
    await test.step('[프로필 이미지] 항목 선택', async () => {
      await 권한상태에서(driver, { 뺀다: ['android.permission.READ_MEDIA_IMAGES'] }, async () => {
        await 첫사용프로필설정열기(driver);
        await verify('[프로필 설정] 화면이 노출된다', await 프로필설정.떴나(), true, { blocker: true });
        await 프로필설정.프로필이미지누르기();
        const 선택기 = await 사진선택기떴나(driver, 10_000);
        const 권한창 = 선택기 ? false : await 권한창떴나(driver, 3_000);
        await verify('사진을 고르는 다른 길이나 권한 안내가 노출된다', 선택기 || 권한창, true);
        if (권한창) await 권한창답하기(driver, '거부');
        if (선택기) await driver.back();
      });
    });
  });

  await test.case(UI_ONBOARD_006, async () => {
    await test.step('추천 계정 목록 영역 진입', async () => {
      await 첫사용안내열기(driver);
      await verify('[내게 맞는 홈 피드 꾸미기] 화면이 노출된다', await 꾸미기.떴나(), true, { blocker: true });
      const 줄수 = await 목록앞글자수(driver, '@');
      if (줄수 === 0) await verify.unread('추천 계정 줄마다 [팔로우] 버튼이 노출된다', '추천 계정 줄');
      else await verify('추천 계정 줄마다 [팔로우] 버튼이 노출된다', (await 목록글자수(driver, '팔로우')) === 줄수, true);
    });
  });
});
