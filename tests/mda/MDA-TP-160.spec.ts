import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 보이나 } from '@platform/kit/parts';
import { z } from 'zod';

import { 계정줄, 굴려서찾았나, 목록안글자포함 } from './helpers/app.helper.js';
import { 설정열기, 창닫고탭화면으로, 홈업데이트아이콘보이나 } from './helpers/profile.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 계정설정화면 } from './pages/account-settings.page.js';
import { 홈화면 } from './pages/home.page.js';
import { 설정화면 } from './pages/settings.page.js';

const UI_SETTINGS_006 = defineCase({
  tcId: 'MDA-UI-SETTINGS-006',
  name: '[앱 설정] 구간에 [동작] 항목이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const UI_SETTINGS_007 = defineCase({
  tcId: 'MDA-UI-SETTINGS-007',
  name: '[Debug settings] 항목이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 디버그 빌드 설치 상태'],
  params: z.object({}),
  expected: null,
});

const UI_SETTINGS_001 = defineCase({
  tcId: 'MDA-UI-SETTINGS-001',
  name: '"새로운 업데이트가 있습니다." 배너가 노출되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 디버그 빌드 설치 상태'],
  params: z.object({}),
  expected: null,
});

const UI_SETTINGS_003 = defineCase({
  tcId: 'MDA-UI-SETTINGS-003',
  name: '"@qa_user1@mastodon.maxihan.com" 계정 줄이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [설정] 화면'],
  params: z.object({}),
  expected: null,
});

const UI_SETTINGS_004 = defineCase({
  tcId: 'MDA-UI-SETTINGS-004',
  name: '앱 [시작] 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [설정] 화면'],
  params: z.object({}),
  expected: null,
});

const UI_SETTINGS_005 = defineCase({
  tcId: 'MDA-UI-SETTINGS-005',
  name: '계정 추가 버튼 문구가 "계정 추가..."로 표시된다',
  platforms: ['android'],
  precondition: ['[설정] 화면'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-160',
  name: '설정 화면을 열어 앱 설정 항목 · 계정 줄 · 업데이트 배너 유무를 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_SETTINGS_006, UI_SETTINGS_007, UI_SETTINGS_001, UI_SETTINGS_003, UI_SETTINGS_004, UI_SETTINGS_005],
});

test(procedure, async ({ driver, params }) => {
  const 설정 = new 설정화면(driver);
  const 배너 = 목록안글자포함('새로운 업데이트가 있습니다.');

  await test.cleanup('치울 것 없음(설정 화면을 열어 보기만 한다)', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    await verify('일반 회원 로그인 상태', await new 홈화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(UI_SETTINGS_006, async () => {
    await test.step('[설정] 화면 진입', async () => {
      await 설정열기(driver);
      await verify('[설정] 화면 제목이 노출된다', await 설정.떴나(), true, { blocker: true });
      const 줄들 = await 설정.줄글자들();
      await verify('[앱 설정] 구간에 [동작] 항목이 노출된다', 줄들.includes('동작'), true);
      await verify('[앱 설정] 구간에 [디스플레이] 항목이 노출된다', 줄들.includes('디스플레이'), true);
      await verify('[앱 설정] 구간에 [Mastodon에 대해] 항목이 노출된다', 줄들.includes('Mastodon에 대해'), true);
    });
  });

  await test.case(UI_SETTINGS_007, async () => {
    await test.step('[설정] 화면 아래로 스크롤', async () => {
      await 설정열기(driver);
      await verify('[설정] 화면 제목이 노출된다', await 설정.떴나(), true, { blocker: true });
      await verify('[Debug settings] 항목이 노출된다', await 굴려서찾았나(driver, 'Debug settings', { 목록: 'list' }), true);
    });
  });

  await test.case(UI_SETTINGS_001, async () => {
    await test.step('[설정] 화면 맨 위로 스크롤', async () => {
      await 설정열기(driver);
      await verify('[설정] 화면 제목이 노출된다', await 설정.떴나(), true, { blocker: true });
      await 굴려서찾았나(driver, '계정', { 목록: 'list' });
      await verify('"새로운 업데이트가 있습니다." 배너가 노출되지 않는다', await 보이나(driver, 배너), false);
    });
    await test.step('[홈] 화면 진입', async () => {
      await 창닫고탭화면으로(driver);
      await new 홈화면(driver).열기();
      await verify('도구 줄에 업데이트 아이콘이 노출되지 않는다', await 홈업데이트아이콘보이나(driver), false);
    });
  });

  await test.case(UI_SETTINGS_003, async () => {
    await test.step('[설정] 화면 [계정] 구간까지 스크롤', async () => {
      await 설정열기(driver);
      await verify('[설정] 화면 제목이 노출된다', await 설정.떴나(), true, { blocker: true });
      await verify('"@qa_user1@mastodon.maxihan.com" 계정 줄이 노출된다', await 굴려서찾았나(driver, 계정줄(params.loginId ?? ''), { 목록: 'list' }), true);
    });
    await test.step('"@qa_user1@mastodon.maxihan.com" 계정 줄 선택', async () => {
      await 설정.항목누르기(계정줄(params.loginId ?? ''));
      await verify('[계정 설정] 화면으로 이동한다', await new 계정설정화면(driver).떴나(), true);
    });
  });

  await test.case(UI_SETTINGS_004, async () => {
    await test.step('[계정] 구간 계정 추가 버튼 선택', async () => {
      await 설정열기(driver);
      await verify('[설정] 화면 제목이 노출된다', await 설정.떴나(), true, { blocker: true });
      await 설정.계정추가누르기();
      await verify('앱 [시작] 화면으로 이동한다', await 설정.시작화면떴나(), true);
      await driver.back();
    });
  });

  await test.case(UI_SETTINGS_005, async () => {
    await test.step('[계정] 구간 계정 추가 버튼까지 스크롤', async () => {
      await 설정열기(driver);
      await verify('[설정] 화면', await 설정.떴나(), true, { blocker: true });
      const 문구 = await 설정.계정추가읽기();
      await verify('계정 추가 버튼 문구가 "계정 추가..."로 표시된다', 문구, '계정 추가...');
      await verify('계정 추가 버튼 문구 끝이 마침표 세 개다', 문구.endsWith('...'), true);
    });
  });
});
