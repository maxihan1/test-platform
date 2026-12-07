import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 목록에글자포함보이나 } from './helpers/compose.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 탭화면으로 } from './helpers/profile.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 알림화면 } from './pages/notifications.page.js';
import { 프로필화면 } from './pages/profile.page.js';

const UI_MEDIA_010 = defineCase({
  tcId: 'MDA-UI-MEDIA-010',
  name: '"Showcase your favorite accounts" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['빈 계정 로그인 상태'],
  held: '보류 — 디바이스 실행 내내 Fail("Showcase your favorite accounts" 문구가 노출된다) (해 본 것: 20261206095951873-내프로필-추천탭.json · 내 프로필 추천 탭 열어 밀며 컬렉션 구간 보기 1번(010 은 빈 계정 대신 일반 회원))',
  params: z.object({}),
  expected: null,
});

const UI_SCRERR_001 = defineCase({
  tcId: 'MDA-UI-SCRERR-001',
  name: '알림 목록에 빈 목록 안내 문구가 노출된다',
  platforms: ['android'],
  precondition: ['빈 계정 로그인 상태; 알림 0건', '빈 계정 로그인 상태; 홈 글 0건'],
  params: z.object({
    loginId: z.string().describe('빈 계정 아이디').optional().meta({ secret: true, account: '빈 계정' }),
    loginPassword: z.string().describe('빈 계정 비밀번호').optional().meta({ secret: true, account: '빈 계정' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-027',
  name: '빈 계정 — 빈 추천 탭과 빈 목록 안내를 본다',
  platforms: ['android'],
  precondition: ['빈 계정 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  cases: [UI_SCRERR_001, UI_MEDIA_010],
});

test(procedure, async ({ driver }) => {
  const 홈 = new 홈화면(driver);
  const 알림 = new 알림화면(driver);
  const 프로필 = new 프로필화면(driver);

  await test.cleanup('치울 것 없음', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_SCRERR_001, async () => {
    await test.step('[알림] 탭 진입', async () => {
      await verify('홈 타임라인 화면이 노출된다', await 홈.떴나(), true, { blocker: true });
      await 알림.열기();
      await verify('알림 목록에 빈 목록 안내 문구가 노출된다', (await 알림.빈안내읽기()) !== '', true);
    });
    await test.step('홈 탭 진입', async () => {
      await 홈.열기();
      await verify('홈 목록에 빈 목록 안내 문구가 노출된다', (await 홈.빈안내읽기()) !== '', true);
    });
  });

  await test.case(UI_MEDIA_010, async () => {
    await test.step('내 프로필 [추천] 탭 진입', async () => {
      await 탭화면으로(driver);
      await 프로필.내프로필열기();
      await 프로필.탭누르기('추천');
      await verify('[추천] 탭이 선택 상태로 표시된다', await 프로필.탭선택됐나('추천'), true, { blocker: true });
      await verify('"Showcase your favorite accounts" 문구가 노출된다', await 목록에글자포함보이나(driver, 'Showcase your favorite accounts', 15_000), true);
      await 홈.열기();
    });
  });
});
