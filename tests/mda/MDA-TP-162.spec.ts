import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 안드로이드버전 } from './helpers/app.helper.js';
import { 디스플레이설정되돌리기, 디스플레이열기 } from './helpers/profile.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 디스플레이화면 } from './pages/display.page.js';

const UI_BEHAVIOR_007 = defineCase({
  tcId: 'MDA-UI-BEHAVIOR-007',
  name: '[테마-화면 스타일] 값이 "기기 모드에 맞춰 자동 적용"으로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 디스플레이 설정 기본값 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const UI_BEHAVIOR_008 = defineCase({
  tcId: 'MDA-UI-BEHAVIOR-008',
  name: '[시스템 동적 색상 적용] 스위치가 켜진 상태로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 디스플레이 설정 기본값 상태'],
  params: z.object({}),
  expected: null,
});

const UI_BEHAVIOR_009 = defineCase({
  tcId: 'MDA-UI-BEHAVIOR-009',
  name: '[열람 주의 표시] 스위치가 켜진 상태로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 디스플레이 설정 기본값 상태'],
  params: z.object({}),
  expected: null,
});

const UI_BEHAVIOR_010 = defineCase({
  tcId: 'MDA-UI-BEHAVIOR-010',
  name: '[민감하다고 표시된 미디어를 숨기기] 스위치가 켜진 상태로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 디스플레이 설정 기본값 상태'],
  params: z.object({}),
  expected: null,
});

const UI_BEHAVIOR_011 = defineCase({
  tcId: 'MDA-UI-BEHAVIOR-011',
  name: '[게시물 상호작용 수] 스위치가 켜진 상태로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 디스플레이 설정 기본값 상태'],
  params: z.object({}),
  expected: null,
});

const UI_BEHAVIOR_012 = defineCase({
  tcId: 'MDA-UI-BEHAVIOR-012',
  name: '[표시 이름에 사용자 지정 이모지 추가] 스위치가 켜진 상태로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 디스플레이 설정 기본값 상태'],
  params: z.object({}),
  expected: null,
});

const FN_BEHAVIOR_007 = defineCase({
  tcId: 'MDA-FN-BEHAVIOR-007',
  name: '[디스플레이] 화면 Android 12 이상 디바이스의 [디스플레이] 화면 진입 시 [시스템 동적 색상 적용] 스위치가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; Android 12(API 31) 이상 디바이스'],
  techniques: ['경계값 분석'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-162',
  name: '디스플레이 화면을 열어 설정 기본값을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_BEHAVIOR_007, UI_BEHAVIOR_008, UI_BEHAVIOR_009, UI_BEHAVIOR_010, UI_BEHAVIOR_011, UI_BEHAVIOR_012, FN_BEHAVIOR_007],
});

test(procedure, async ({ driver }) => {
  const 화면 = new 디스플레이화면(driver);

  await test.cleanup('테마 · [열람 주의 표시] · [게시물 상호작용 수]를 기본값으로 되돌리기', async () => {
    await 디스플레이설정되돌리기(driver);
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_BEHAVIOR_007, async () => {
    await test.step('[디스플레이] 화면 진입', async () => {
      await 디스플레이열기(driver);
      await verify('[디스플레이] 화면 제목이 노출된다', await 화면.떴나(), true, { blocker: true });
      await verify('[테마-화면 스타일] 값이 "기기 모드에 맞춰 자동 적용"으로 표시된다', await 화면.항목값읽기('테마-화면 스타일'), '기기 모드에 맞춰 자동 적용');
    });
  });

  await test.case(UI_BEHAVIOR_008, async () => {
    await test.step('[디스플레이] 화면 [시스템 동적 색상 적용] 줄까지 스크롤', async () => {
      await 디스플레이열기(driver);
      await verify('[디스플레이] 화면 제목이 노출된다', await 화면.떴나(), true, { blocker: true });
      await verify('[시스템 동적 색상 적용] 스위치가 켜진 상태로 표시된다', await 화면.스위치켜졌나('시스템 동적 색상 적용'), true);
    });
  });

  await test.case(UI_BEHAVIOR_009, async () => {
    await test.step('[디스플레이] 화면 [열람 주의 표시] 줄까지 스크롤', async () => {
      await 디스플레이열기(driver);
      await verify('[디스플레이] 화면 제목이 노출된다', await 화면.떴나(), true, { blocker: true });
      await verify('[열람 주의 표시] 스위치가 켜진 상태로 표시된다', await 화면.스위치켜졌나('열람 주의 표시'), true);
    });
  });

  await test.case(UI_BEHAVIOR_010, async () => {
    await test.step('[디스플레이] 화면 [민감하다고 표시된 미디어를 숨기기] 줄까지 스크롤', async () => {
      await 디스플레이열기(driver);
      await verify('[디스플레이] 화면 제목이 노출된다', await 화면.떴나(), true, { blocker: true });
      await verify('[민감하다고 표시된 미디어를 숨기기] 스위치가 켜진 상태로 표시된다', await 화면.스위치켜졌나('민감하다고 표시된 미디어를 숨기기'), true);
    });
  });

  await test.case(UI_BEHAVIOR_011, async () => {
    await test.step('[디스플레이] 화면 [게시물 상호작용 수] 줄까지 스크롤', async () => {
      await 디스플레이열기(driver);
      await verify('[디스플레이] 화면 제목이 노출된다', await 화면.떴나(), true, { blocker: true });
      await verify('[게시물 상호작용 수] 스위치가 켜진 상태로 표시된다', await 화면.스위치켜졌나('게시물 상호작용 수'), true);
    });
  });

  await test.case(UI_BEHAVIOR_012, async () => {
    await test.step('[디스플레이] 화면 [표시 이름에 사용자 지정 이모지 추가] 줄까지 스크롤', async () => {
      await 디스플레이열기(driver);
      await verify('[디스플레이] 화면 제목이 노출된다', await 화면.떴나(), true, { blocker: true });
      await verify('[표시 이름에 사용자 지정 이모지 추가] 스위치가 켜진 상태로 표시된다', await 화면.스위치켜졌나('표시 이름에 사용자 지정 이모지 추가'), true);
    });
  });

  await test.case(FN_BEHAVIOR_007, async () => {
    await test.step('Android 12 이상 디바이스의 [디스플레이] 화면 진입', async () => {
      await verify('디바이스 Android 버전이 12 이상이다', (await 안드로이드버전(driver)) >= 12, true, { blocker: true });
      await 디스플레이열기(driver);
      await verify('[디스플레이] 화면 제목이 노출된다', await 화면.떴나(), true, { blocker: true });
      await verify('[시스템 동적 색상 적용] 스위치가 노출된다', await 화면.스위치있나('시스템 동적 색상 적용'), true);
    });
  });
});
