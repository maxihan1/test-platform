import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 뜰때까지, 보이나 } from '@platform/kit/parts';
import { z } from 'zod';

import { 계정줄, 굴려서글자포함, 누르기, 목록안글자포함 } from './helpers/app.helper.js';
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
  name: '계정 추가 버튼 문구가 "계정 추가…"로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [설정] 화면'],
  params: z.object({}),
  expected: null,
});

const UI_SETTINGS_002 = defineCase({
  tcId: 'MDA-UI-SETTINGS-002',
  name: '"새로운 업데이트가 있습니다." 배너가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; githubRelease 빌드 설치 상태; 새 버전 배포 상태'],
  held: '보류 — githubRelease 빌드 없음 — 테스트 빌드는 디버그 빌드다 (해 본 것: 20261205104417229-설정화면정보.json · 설정 정보 확인 1번)',
  params: z.object({}),
  expected: null,
});

const FN_SETTINGS_001 = defineCase({
  tcId: 'MDA-FN-SETTINGS-001',
  name: '[설정] 화면 업데이트 배너 [다운로드] 선택 시 "다운로드 중…" 진행률 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; githubRelease 빌드 설치 상태; 새 버전 배포 상태'],
  held: '보류 — githubRelease 빌드 없음 — 테스트 빌드는 디버그 빌드다 (해 본 것: 20261205104417229-설정화면정보.json · 설정 정보 확인 1번)',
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
  cases: [UI_SETTINGS_006, UI_SETTINGS_007, UI_SETTINGS_001, UI_SETTINGS_003, UI_SETTINGS_004, UI_SETTINGS_005, UI_SETTINGS_002, FN_SETTINGS_001],
});

test(procedure, async ({ driver, params }) => {
  const 설정 = new 설정화면(driver);
  const 배너 = 목록안글자포함('새로운 업데이트가 있습니다.');

  await test.cleanup('치울 것 없음(설정 화면을 열어 보기만 한다)', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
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
      await verify('[Debug settings] 항목이 노출된다', await 뜰때까지(driver, 굴려서글자포함('Debug settings'), 10_000), true);
    });
  });

  await test.case(UI_SETTINGS_001, async () => {
    await test.step('[설정] 화면 맨 위로 스크롤', async () => {
      await 설정열기(driver);
      await verify('[설정] 화면 제목이 노출된다', await 설정.떴나(), true, { blocker: true });
      await 뜰때까지(driver, 굴려서글자포함('계정'), 10_000);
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
      await verify('"@qa_user1@mastodon.maxihan.com" 계정 줄이 노출된다', await 뜰때까지(driver, 굴려서글자포함(계정줄(params.loginId ?? '')), 10_000), true);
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
      await verify('[설정] 화면 제목이 노출된다', await 설정.떴나(), true, { blocker: true });
      await verify('계정 추가 버튼 문구가 "계정 추가…"로 표시된다', await 설정.계정추가읽기(), '계정 추가…');
    });
  });

  await test.case(UI_SETTINGS_002, async () => {
    await test.step('githubRelease 빌드의 [설정] 화면 진입', async () => {
      await 설정열기(driver);
      await verify('[설정] 화면 제목이 노출된다', await 설정.떴나(), true, { blocker: true });
      await verify('"새로운 업데이트가 있습니다." 배너가 노출된다', await 뜰때까지(driver, 배너, 10_000), true);
      await verify('배너에 "버전" 문구가 노출된다', await 보이나(driver, 목록안글자포함('버전')), true);
      await verify('배너에 [다운로드] 버튼이 노출된다', await 보이나(driver, 목록안글자포함('다운로드')), true);
    });
  });

  await test.case(FN_SETTINGS_001, async () => {
    await test.step('업데이트 배너 [다운로드] 선택', async () => {
      await 설정열기(driver);
      await verify('[설정] 화면 제목이 노출된다', await 설정.떴나(), true, { blocker: true });
      await 누르기(driver, 목록안글자포함('다운로드'));
      await verify('"다운로드 중…" 진행률 문구가 노출된다', await 뜰때까지(driver, 목록안글자포함('다운로드 중'), 10_000), true);
      await verify('[취소] 버튼이 노출된다', await 보이나(driver, 목록안글자포함('취소')), true);
      await verify('다운로드가 끝난 뒤 [설치] 버튼이 노출된다', await 뜰때까지(driver, 목록안글자포함('설치'), 60_000), true);
    });
  });
});
