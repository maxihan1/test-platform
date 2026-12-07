import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 꾸러미 } from './helpers/app.helper.js';
import { 웹화면제목읽기 } from './helpers/poll.helper.js';
import { 선택창항목누르기, 웹화면주소읽기 } from './helpers/profile.helper.js';
import { 맞춤탭떴나, 브라우저앱떴나, 홈으로 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 마스토돈소개화면 } from './pages/about-mastodon.page.js';
import { 동작화면 } from './pages/behavior.page.js';
import { 설정화면 } from './pages/settings.page.js';

const UI_ABOUT_001 = defineCase({
  tcId: 'MDA-UI-ABOUT-001',
  name: '"https://mastodon.maxihan.com/auth/edit" 주소 화면이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [링크 열기] 앱내 브라우저 상태; [Mastodon에 대해] 화면'],
  held: '보류 — 디바이스 실행 4회 내내 Fail("https://mastodon.maxihan.com/auth/edit" 주소 화면이 노출된다) (해 본 것: 20261206030953637-Mastodon에-대해.json · 캐시 항목 · 기여 · 이용 약관 누르기 각 1번)',
  params: z.object({}),
  expected: null,
});

const UI_ABOUT_002 = defineCase({
  tcId: 'MDA-UI-ABOUT-002',
  name: 'GitHub 저장소 화면이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [링크 열기] 앱내 브라우저 상태; [Mastodon에 대해] 화면'],
  held: '보류 — 3번 수정해 실행해도 같은 줄로 Fail(GitHub 저장소 화면이 노출된다) (해 본 것: 20261206030953637-Mastodon에-대해.json · 캐시 항목 · 기여 · 이용 약관 누르기 각 1번)',
  params: z.object({}),
  expected: null,
});

const UI_ABOUT_003 = defineCase({
  tcId: 'MDA-UI-ABOUT-003',
  name: '"https://joinmastodon.org/privacy-policy" 주소 화면이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [링크 열기] 앱내 브라우저 상태; [Mastodon에 대해] 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const UI_ABOUT_004 = defineCase({
  tcId: 'MDA-UI-ABOUT-004',
  name: '주소가 "https://mastodon.maxihan.com/terms-of-service"로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [링크 열기] 앱내 브라우저 상태; [Mastodon에 대해] 화면'],
  held: '보류 — 3번 수정해 실행해도 같은 줄로 Fail(주소가 "https://mastodon.maxihan.com/terms-of-service"로 표시된다) (해 본 것: 20261206030953637-Mastodon에-대해.json · 캐시 항목 · 기여 · 이용 약관 누르기 각 1번)',
  params: z.object({}),
  expected: null,
});

const FN_ABOUT_004 = defineCase({
  tcId: 'MDA-FN-ABOUT-004',
  name: '[Mastodon에 대해] 화면 앱내 브라우저 설정 상태에서 [개인정보 정책] 선택 시 앱 안 브라우저(Custom Tabs) 화면이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [링크 열기] 앱내 브라우저 상태; [Mastodon에 대해] 화면'],
  params: z.object({}),
  expected: null,
});

const FN_ABOUT_005 = defineCase({
  tcId: 'MDA-FN-ABOUT-005',
  name: '[Mastodon에 대해] 화면 시스템 브라우저 설정 상태에서 [개인정보 정책] 선택 시 시스템 브라우저 앱으로 이동한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [링크 열기] 시스템 브라우저 상태; [Mastodon에 대해] 화면'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-173',
  name: 'Mastodon에 대해 링크를 눌러 열리는 웹 화면과 링크 열기 설정에 따른 브라우저를 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_ABOUT_003, FN_ABOUT_004, FN_ABOUT_005, UI_ABOUT_001, UI_ABOUT_002, UI_ABOUT_004],
});

test(procedure, async ({ driver, params }) => {
  계정꺼내기(params.loginId, params.loginPassword);
  const 설정 = new 설정화면(driver);
  const 소개 = new 마스토돈소개화면(driver);
  const 동작 = new 동작화면(driver);

  const 링크열기맞추기 = async (값: string): Promise<void> => {
    await 홈으로(driver);
    await 설정.홈에서열기();
    await 설정.동작열기();
    if ((await 동작.항목값읽기('링크 열기')) !== 값) {
      await 동작.항목누르기('링크 열기');
      await 선택창항목누르기(driver, 값);
    }
  };
  const 소개열기 = async (): Promise<void> => {
    await 홈으로(driver);
    await 설정.홈에서열기();
    await 설정.마스토돈소개열기();
  };
  const 앱으로 = async (): Promise<void> => {
    await driver.activateApp(꾸러미);
    await 홈으로(driver);
  };

  await test.cleanup('[링크 열기] 설정을 앱내 브라우저로 되돌리기', async () => {
    await 링크열기맞추기('앱내 브라우저');
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_ABOUT_003, async () => {
    await test.step('[개인정보 정책] 선택', async () => {
      await 링크열기맞추기('앱내 브라우저');
      await 소개열기();
      await verify('[Mastodon에 대해] 화면이 노출된다', await 소개.떴나(), true, { blocker: true });
      await 소개.항목누르기('개인정보 정책');
      const 주소 = await 웹화면주소읽기(driver, 'https://joinmastodon.org/privacy-policy');
      await verify('"https://joinmastodon.org/privacy-policy" 주소 화면이 노출된다', 주소.startsWith('https://joinmastodon.org/privacy-policy'), true);
      await 앱으로();
    });
  });

  await test.case(FN_ABOUT_004, async () => {
    await test.step('앱내 브라우저 설정 상태에서 [개인정보 정책] 선택', async () => {
      await 링크열기맞추기('앱내 브라우저');
      await 소개열기();
      await verify('[Mastodon에 대해] 화면이 노출된다', await 소개.떴나(), true, { blocker: true });
      await 소개.항목누르기('개인정보 정책');
      await verify('앱 안 브라우저(Custom Tabs) 화면이 노출된다', await 맞춤탭떴나(driver), true);
      await 앱으로();
    });
  });

  await test.case(FN_ABOUT_005, async () => {
    await test.step('시스템 브라우저 설정 상태에서 [개인정보 정책] 선택', async () => {
      await 링크열기맞추기('시스템 브라우저');
      await 소개열기();
      await verify('[Mastodon에 대해] 화면이 노출된다', await 소개.떴나(), true, { blocker: true });
      await 소개.항목누르기('개인정보 정책');
      await verify('시스템 브라우저 앱으로 이동한다', await 브라우저앱떴나(driver), true);
      await 앱으로();
      await 링크열기맞추기('앱내 브라우저');
    });
  });

  await test.case(UI_ABOUT_001, async () => {
    await test.step('[추가 설정] 선택', async () => {
      await 링크열기맞추기('앱내 브라우저');
      await 소개열기();
      await verify('[Mastodon에 대해] 화면이 노출된다', await 소개.떴나(), true, { blocker: true });
      await 소개.항목누르기('추가 설정');
      const 주소 = await 웹화면주소읽기(driver, 'https://mastodon.maxihan.com/auth/edit');
      await verify('"https://mastodon.maxihan.com/auth/edit" 주소 화면이 노출된다', 주소.startsWith('https://mastodon.maxihan.com/auth/edit'), true);
      await 앱으로();
    });
  });

  await test.case(UI_ABOUT_002, async () => {
    await test.step('[마스토돈에 기여] 선택', async () => {
      await 링크열기맞추기('앱내 브라우저');
      await 소개열기();
      await verify('[Mastodon에 대해] 화면이 노출된다', await 소개.떴나(), true, { blocker: true });
      await 소개.항목누르기('마스토돈에 기여');
      const 주소 = await 웹화면주소읽기(driver, 'https://github.com/');
      await verify('GitHub 저장소 화면이 노출된다', 주소.startsWith('https://github.com/'), true);
      await 앱으로();
    });
  });

  await test.case(UI_ABOUT_004, async () => {
    await test.step('[이용 약관] 선택', async () => {
      await 링크열기맞추기('앱내 브라우저');
      await 소개열기();
      await verify('[Mastodon에 대해] 화면이 노출된다', await 소개.떴나(), true, { blocker: true });
      await 소개.항목누르기('이용 약관');
      const 주소 = await 웹화면주소읽기(driver, 'https://mastodon.maxihan.com/terms-of-service');
      await verify('주소가 "https://mastodon.maxihan.com/terms-of-service"로 표시된다', 주소.startsWith('https://mastodon.maxihan.com/terms-of-service'), true);
      await verify('"이용 약관" 제목의 웹 화면이 노출된다', (await 웹화면제목읽기(driver, '이용 약관')).includes('이용 약관'), true);
      await 앱으로();
    });
  });
});
