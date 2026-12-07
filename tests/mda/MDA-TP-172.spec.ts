import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 클립보드쓰기, 클립보드읽기, 토스트글 } from '@platform/kit/parts';
import { z } from 'zod';

import { 홈으로 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 마스토돈소개화면 } from './pages/about-mastodon.page.js';
import { 설정화면 } from './pages/settings.page.js';

const UI_ABOUT_005 = defineCase({
  tcId: 'MDA-UI-ABOUT-005',
  name: '[미디어 캐시 지우기] 부제에 캐시 크기가 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 미디어 캐시 0 초과 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const UI_ABOUT_006 = defineCase({
  tcId: 'MDA-UI-ABOUT-006',
  name: '"안드로이드용 마스토돈 v2.13.5 (194)" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({}),
  expected: null,
});

const FN_ABOUT_003 = defineCase({
  tcId: 'MDA-FN-ABOUT-003',
  name: '[Mastodon에 대해] 화면 "안드로이드용 마스토돈 v2.13.5 (194)" 문구 선택 시 클립보드에 "2.13.5"가 든 버전 정보가 복사된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [Mastodon에 대해] 화면'],
  params: z.object({}),
  expected: null,
});

const FN_ABOUT_002 = defineCase({
  tcId: 'MDA-FN-ABOUT-002',
  name: '[Mastodon에 대해] 화면 [미디어 캐시 지우기] 선택 시 "미디어 캐시 지워짐" 토스트가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 미디어 캐시 0 초과 상태'],
  held: '보류 — 3번 수정해 실행해도 같은 줄로 Fail("미디어 캐시 지워짐" 토스트가 노출된다) — 디바이스 살펴보기에서는 그 토스트가 떴지만 케이스의 토스트 읽기가 한 번도 못 읽었다 (해 본 것: 20261206030953637-Mastodon에-대해.json · 캐시 항목 · 기여 · 이용 약관 누르기 각 1번)',
  params: z.object({}),
  expected: null,
});

const FN_ABOUT_001 = defineCase({
  tcId: 'MDA-FN-ABOUT-001',
  name: '[Mastodon에 대해] 화면 캐시를 지운 [Mastodon에 대해] 화면 재진입 시 [미디어 캐시 지우기] 항목이 비활성화된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 미디어 캐시 0 상태'],
  held: '보류 — 3번 수정해 실행해도 같은 줄로 Fail("미디어 캐시 지우기" 항목이 비활성화된다) (해 본 것: 20261206030953637-Mastodon에-대해.json · 캐시 항목 · 기여 · 이용 약관 누르기 각 1번)',
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-172',
  name: 'Mastodon에 대해 화면에서 미디어 캐시와 버전 문구를 보고 캐시를 지운다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_ABOUT_005, UI_ABOUT_006, FN_ABOUT_003, FN_ABOUT_002, FN_ABOUT_001],
});

test(procedure, async ({ driver, params }) => {
  계정꺼내기(params.loginId, params.loginPassword);
  const 설정 = new 설정화면(driver);
  const 소개 = new 마스토돈소개화면(driver);
  const 버전 = '안드로이드용 마스토돈 v2.13.5 (194)';

  const 소개열기 = async (): Promise<void> => {
    await 홈으로(driver);
    await 설정.홈에서열기();
    await 설정.마스토돈소개열기();
  };

  await test.cleanup('치울 것 없음 — 미디어 캐시는 앱이 다시 채운다', async () => undefined);

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_ABOUT_005, async () => {
    await test.step('[Mastodon에 대해] 화면 진입', async () => {
      await 소개열기();
      await verify('[Mastodon에 대해] 화면이 노출된다', await 소개.떴나(), true, { blocker: true });
      await verify('[미디어 캐시 지우기] 부제에 캐시 크기가 표시된다', /\d+(\.\d+)?\s?(B|KB|MB|GB|바이트)/i.test(await 소개.캐시크기읽기()), true);
    });
  });

  await test.case(UI_ABOUT_006, async () => {
    await test.step('[Mastodon에 대해] 화면 맨 아래로 스크롤', async () => {
      await 소개열기();
      await verify('[Mastodon에 대해] 화면이 노출된다', await 소개.떴나(), true, { blocker: true });
      await verify('"안드로이드용 마스토돈 v2.13.5 (194)" 문구가 노출된다', await 소개.버전줄읽기(), 버전);
    });
  });

  await test.case(FN_ABOUT_003, async () => {
    await test.step('"안드로이드용 마스토돈 v2.13.5 (194)" 문구 선택', async () => {
      await 소개열기();
      await verify('[Mastodon에 대해] 화면이 노출된다', await 소개.떴나(), true, { blocker: true });
      await 클립보드쓰기(driver, '-');
      await 소개.버전줄누르기();
      await verify('클립보드에 "2.13.5"가 든 버전 정보가 복사된다', (await 클립보드읽기(driver)).includes('2.13.5'), true);
    });
  });

  await test.case(FN_ABOUT_002, async () => {
    await test.step('[미디어 캐시 지우기] 선택', async () => {
      await 소개열기();
      await verify('[Mastodon에 대해] 화면이 노출된다', await 소개.떴나(), true, { blocker: true });
      await 소개.캐시지우기누르기();
      await verify('"미디어 캐시 지워짐" 토스트가 노출된다', await 토스트글(driver, '//android.widget.Toast', 10_000), '미디어 캐시 지워짐');
    });
  });

  await test.case(FN_ABOUT_001, async () => {
    await test.step('캐시를 지운 [Mastodon에 대해] 화면 재진입', async () => {
      await 소개열기();
      await verify('[Mastodon에 대해] 화면이 노출된다', await 소개.떴나(), true, { blocker: true });
      await verify('[미디어 캐시 지우기] 항목이 비활성화된다', await 소개.캐시지우기켜졌나(), false);
    });
  });
});
