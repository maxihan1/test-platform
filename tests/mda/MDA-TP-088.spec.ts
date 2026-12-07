import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 가입단계열기 } from './helpers/signup.helper.js';
import { 시작화면열기 } from './helpers/start.helper.js';
import { 개인정보화면 } from './pages/privacy-policy.page.js';
import { 서버고르기화면 } from './pages/server-pick.page.js';
import { 서버규칙화면 } from './pages/server-rules.page.js';

const 초대링크 = 'https://mastodon.maxihan.com/invite/qajoinmt';
const 앱방침 = 'Mastodon for Android Privacy Policy';

function 한칸으로(글: string): string {
  return 글.replace(/\s+/g, ' ').trim();
}

const UI_SIGNUP_001 = defineCase({
  tcId: 'MDA-UI-SIGNUP-001',
  name: '"서버 규칙" 제목이 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [서버 규칙] 화면'],
  params: z.object({}),
  expected: null,
});

const UI_SIGNUP_003 = defineCase({
  tcId: 'MDA-UI-SIGNUP-003',
  name: '서버 규칙 목록이 0건 표시된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [서버 규칙] 화면'],
  params: z.object({}),
  expected: null,
});

const FN_SIGNUP_001 = defineCase({
  tcId: 'MDA-FN-SIGNUP-001',
  name: '[서버 규칙] 화면 [동의 안 함] 버튼 선택 시 가입 경로 서버 고르기 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [서버 규칙] 화면'],
  params: z.object({}),
  expected: null,
});

const UI_SIGNUP_004 = defineCase({
  tcId: 'MDA-UI-SIGNUP-004',
  name: '"당신의 개인정보" 제목이 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [당신의 개인정보] 화면'],
  params: z.object({}),
  expected: null,
});

const UI_SIGNUP_005 = defineCase({
  tcId: 'MDA-UI-SIGNUP-005',
  name: '[Mastodon for Android Privacy Policy] 링크가 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [당신의 개인정보] 화면'],
  params: z.object({}),
  expected: null,
});

const UI_SIGNUP_006 = defineCase({
  tcId: 'MDA-UI-SIGNUP-006',
  name: '서버 개인정보처리방침 링크가 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [당신의 개인정보] 화면'],
  params: z.object({}),
  expected: null,
});

const UI_SIGNUP_007 = defineCase({
  tcId: 'MDA-UI-SIGNUP-007',
  name: '서버 이용 약관 링크가 노출되지 않는다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [당신의 개인정보] 화면'],
  params: z.object({}),
  expected: null,
});

const FN_SIGNUP_003 = defineCase({
  tcId: 'MDA-FN-SIGNUP-003',
  name: '[당신의 개인정보] 화면 [당신의 개인정보] 화면 비동의 버튼 선택 시 가입 경로 서버 고르기 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [당신의 개인정보] 화면'],
  params: z.object({}),
  expected: null,
});

const UI_SIGNUP_002 = defineCase({
  tcId: 'MDA-UI-SIGNUP-002',
  name: '"계속 진행하는 것으로 의 중재자들에 의해 정해지고 관리되는 규칙들에 동의하는 것으로 간주합니다." 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [서버 규칙] 화면'],
  params: z.object({}),
  expected: null,
});

const UI_SIGNUP_008 = defineCase({
  tcId: 'MDA-UI-SIGNUP-008',
  name: '[동의합니다] 버튼이 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [당신의 개인정보] 화면'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-088',
  name: '서버 규칙과 개인정보 화면을 보고 동의 안 함으로 서버 고르기에 돌아간다',
  platforms: ['android'],
  precondition: ['로그아웃 상태'],
  cases: [UI_SIGNUP_001, UI_SIGNUP_003, FN_SIGNUP_001, UI_SIGNUP_004, UI_SIGNUP_005, UI_SIGNUP_006, UI_SIGNUP_007, FN_SIGNUP_003, UI_SIGNUP_002, UI_SIGNUP_008],
});

test(procedure, async ({ driver }) => {
  const 규칙 = new 서버규칙화면(driver);
  const 개인정보 = new 개인정보화면(driver);
  const 서버고르기 = new 서버고르기화면(driver);

  await test.cleanup('치울 것 없음 — 가입을 보내지 않는다', async () => {});

  await test.step('시작 화면 진입', async () => {
    await 시작화면열기(driver);
  });

  await test.case(UI_SIGNUP_001, async () => {
    await test.step('[서버 규칙] 화면 진입', async () => {
      await 가입단계열기(driver, '서버 규칙', 초대링크);
      await verify('[서버 규칙] 화면이 노출된다', await 규칙.떴나(), true, { blocker: true });
      await verify('"서버 규칙" 제목이 노출된다', await 규칙.제목읽기(), '서버 규칙');
      await verify('[동의합니다] 버튼이 노출된다', await 규칙.동의버튼읽기(), '동의합니다');
      await verify('[동의 안 함] 버튼이 노출된다', await 규칙.비동의버튼읽기(), '동의 안 함');
    });
  });

  await test.case(UI_SIGNUP_003, async () => {
    await test.step('[서버 규칙] 화면 규칙 목록 영역 진입', async () => {
      await 가입단계열기(driver, '서버 규칙', 초대링크);
      await verify('[서버 규칙] 화면이 노출된다', await 규칙.떴나(), true, { blocker: true });
      await verify('서버 규칙 목록이 0건 표시된다', await 규칙.규칙수(), 0);
    });
  });

  await test.case(FN_SIGNUP_001, async () => {
    await test.step('[동의 안 함] 버튼 선택', async () => {
      await 가입단계열기(driver, '서버 규칙', 초대링크);
      await verify('[서버 규칙] 화면이 노출된다', await 규칙.떴나(), true, { blocker: true });
      await 규칙.비동의누르기();
      await verify('가입 경로 서버 고르기 화면으로 이동한다', await 서버고르기.가입경로떴나(15_000), true);
    });
  });

  await test.case(UI_SIGNUP_004, async () => {
    await test.step('[당신의 개인정보] 화면 진입', async () => {
      await 가입단계열기(driver, '당신의 개인정보', 초대링크);
      await verify('[당신의 개인정보] 화면이 노출된다', await 개인정보.떴나(), true, { blocker: true });
      await verify('"당신의 개인정보" 제목이 노출된다', await 개인정보.제목읽기(), '당신의 개인정보');
      const 본문 = 한칸으로(await 개인정보.본문읽기());
      await verify(
        '"마스토돈 앱은 아무런 정보도 수집하지 않지만, 당신이 가입하는 서버는 다른 정책을 가질 수 있습니다." 문구가 노출된다',
        본문.includes('마스토돈 앱은 아무런 정보도 수집하지 않지만, 당신이 가입하는 서버는 다른 정책을 가질 수 있습니다.'),
        true,
      );
    });
  });

  await test.case(UI_SIGNUP_005, async () => {
    await test.step('[당신의 개인정보] 화면 앱 방침 링크 영역 진입', async () => {
      await 가입단계열기(driver, '당신의 개인정보', 초대링크);
      await verify('[당신의 개인정보] 화면이 노출된다', await 개인정보.떴나(), true, { blocker: true });
      await verify('[Mastodon for Android Privacy Policy] 링크가 노출된다', (await 개인정보.링크제목들()).includes(앱방침), true);
      await verify('"요약: 우리는 어떤 정보도 수집하거나 처리하지 않습니다." 부제가 노출된다', (await 개인정보.링크부제들()).includes('요약: 우리는 어떤 정보도 수집하거나 처리하지 않습니다.'), true);
    });
  });

  await test.case(UI_SIGNUP_006, async () => {
    await test.step('[당신의 개인정보] 화면 서버 방침 링크 영역 진입', async () => {
      await 가입단계열기(driver, '당신의 개인정보', 초대링크);
      await verify('[당신의 개인정보] 화면이 노출된다', await 개인정보.떴나(), true, { blocker: true });
      const 제목들 = await 개인정보.링크제목들();
      await verify('서버 개인정보처리방침 링크가 노출된다', 제목들.some((제목) => 제목.includes('개인정보처리방침')), true);
    });
  });

  await test.case(UI_SIGNUP_007, async () => {
    await test.step('[당신의 개인정보] 화면 이용 약관 영역 진입', async () => {
      await 가입단계열기(driver, '당신의 개인정보', 초대링크);
      await verify('[당신의 개인정보] 화면이 노출된다', await 개인정보.떴나(), true, { blocker: true });
      const 제목들 = await 개인정보.링크제목들();
      const 그밖링크 = 제목들.filter((제목) => 제목 !== 앱방침 && !제목.includes('개인정보처리방침'));
      await verify('서버 이용 약관 링크가 노출되지 않는다', 그밖링크.length > 0, false);
    });
  });

  await test.case(FN_SIGNUP_003, async () => {
    await test.step('[당신의 개인정보] 화면 비동의 버튼 선택', async () => {
      await 가입단계열기(driver, '당신의 개인정보', 초대링크);
      await verify('[당신의 개인정보] 화면이 노출된다', await 개인정보.떴나(), true, { blocker: true });
      await 개인정보.비동의누르기();
      await verify('가입 경로 서버 고르기 화면으로 이동한다', await 서버고르기.가입경로떴나(15_000), true);
    });
  });

  await test.case(UI_SIGNUP_002, async () => {
    await test.step('[서버 규칙] 화면 안내 문구 영역 진입', async () => {
      await 가입단계열기(driver, '서버 규칙', 초대링크);
      await verify('[서버 규칙] 화면이 노출된다', await 규칙.떴나(), true, { blocker: true });
      const 안내 = 한칸으로(await 규칙.안내읽기());
      await verify(
        '"계속 진행하는 것으로 의 중재자들에 의해 정해지고 관리되는 규칙들에 동의하는 것으로 간주합니다." 문구가 노출된다',
        안내.startsWith('계속 진행하는 것으로 ') && 안내.endsWith('의 중재자들에 의해 정해지고 관리되는 규칙들에 동의하는 것으로 간주합니다.'),
        true,
      );
    });
  });

  await test.case(UI_SIGNUP_008, async () => {
    await test.step('[당신의 개인정보] 화면 하단 버튼 영역 진입', async () => {
      await 가입단계열기(driver, '당신의 개인정보', 초대링크);
      await verify('[당신의 개인정보] 화면이 노출된다', await 개인정보.떴나(), true, { blocker: true });
      await verify('[동의합니다] 버튼이 노출된다', await 개인정보.동의버튼읽기(), '동의합니다');
      await verify('[에 대해 비동의] 버튼이 노출된다', (await 개인정보.비동의버튼읽기()).endsWith('에 대해 비동의'), true);
    });
  });
});
