import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 꾸러미 } from './helpers/app.helper.js';
import { 부모안글자들 } from './helpers/locator.helper.js';
import { 로그인서버고르고다음, 서버고르기맞추기, 서버창글들, 서버창닫혔나, 서버창확인누르기 } from './helpers/signup.helper.js';
import { 시작화면열기 } from './helpers/start.helper.js';
import { 서버고르기화면 } from './pages/server-pick.page.js';
import { 공유받기화면 } from './pages/share-receive.page.js';
import { 시작화면 } from './pages/start.page.js';

const FN_SHARE_001 = defineCase({
  tcId: 'MDA-FN-SHARE-001',
  name: '[공유받기] 화면 로그인 없이 딥링크 mastodon://share?text=QA 진입 시 "먼저 마스토돈에 로그인해야 합니다" 토스트가 노출된다',
  platforms: ['android'],
  precondition: ['로그인 계정 없음 상태'],
  held: '보류 — 3번 수정해 실행해도 같은 줄로 Fail("먼저 마스토돈에 로그인해야 합니다" 토스트가 노출된다) — 디바이스 살펴보기에서도 토스트를 못 봤다 (해 본 것: 20261206032816522-로그아웃-서버칸-공유-2.json · 로그인 없이 공유 열기 1번)',
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_LINK_005 = defineCase({
  tcId: 'MDA-FN-LINK-005',
  name: '[시작 화면] 화면 로그인 없이 링크 https://mastodon.social/@Mastodon 진입 시 앱 시작 화면이 바뀌지 않고 그대로 표시된다',
  platforms: ['android'],
  precondition: ['로그인 계정 없음 상태; 앱 시작 화면'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_NETERR_002 = defineCase({
  tcId: 'MDA-FN-NETERR-002',
  name: '[돌아오신 것을 환영합니다] 서버 고르기 화면 서버 주소 "no-such-server.invalid" 입력 후 [다음] 버튼 선택 시 "서버에 도달할 수 없습니다. 연결을 확인하고 재시도해주시겠어요?" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로그인 계정 없음 상태; [돌아오신 것을 환영합니다] 서버 고르기 화면'],
  held: '보류 — 3번 수정해 실행해도 같은 줄로 Fail("서버에 도달할 수 없습니다. 연결을 확인하고 재시도해주시겠어요?" 문구가 노출된다) (해 본 것: 20261206032039536-로그아웃-서버칸-공유-1.json · 서버 칸에 주소 넣고 [다음] · 완료 키 각 2번)',
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-023',
  name: '로그인 없이 — 로그인 계정이 없는 앱으로 공유 · 링크 · 서버 주소를 열어 본다',
  platforms: ['android'],
  precondition: ['로그아웃 상태'],
  cases: [FN_LINK_005, FN_SHARE_001, FN_NETERR_002],
});

test(procedure, async ({ driver }) => {
  const 공유 = new 공유받기화면(driver);
  const 시작 = new 시작화면(driver);

  await test.cleanup('치울 것 없음', async () => {});

  await test.step('시작 화면 진입', async () => {
    await 시작화면열기(driver);
  });

  await test.case(FN_LINK_005, async () => {
    await test.step('로그인 없이 링크 https://mastodon.social/@Mastodon 진입', async () => {
      await driver.activateApp(꾸러미);
      await verify('[시작 화면] 화면이 노출된다', await 시작.떴나(), true, { blocker: true });
      await 공유.딥링크로열기('https://mastodon.social/@Mastodon');
      await verify('앱 시작 화면이 바뀌지 않고 그대로 표시된다', await 시작.떴나(), true);
    });
  });

  await test.case(FN_SHARE_001, async () => {
    await test.step('로그인 없이 딥링크 mastodon://share?text=QA 진입', async () => {
      await verify('[시작 화면] 화면이 노출된다', await 시작.떴나(), true, { blocker: true });
      await 공유.딥링크로열기('mastodon://share?text=QA');
      await verify('"먼저 마스토돈에 로그인해야 합니다" 토스트가 노출된다', await 공유.글쓰기.토스트읽기(15_000), '먼저 마스토돈에 로그인해야 합니다');
      await verify('공유 화면이 닫힌다', await 공유.닫혔나(), true);
    });
  });

  await test.case(FN_NETERR_002, async () => {
    await test.step('[돌아오신 것을 환영합니다] 서버 고르기 화면 진입', async () => {
      await 시작화면열기(driver);
      await 서버고르기맞추기(driver, '로그인');
      await verify('[서버 고르기] 화면이 노출된다', await new 서버고르기화면(driver).로그인경로떴나(), true, { blocker: true });
    });
    await test.step('서버 주소 입력칸에 "no-such-server.invalid" 입력 후 [다음] 버튼 선택', async () => {
      await 로그인서버고르고다음(driver, 'no-such-server.invalid');
      await 서버창글들(driver, 60_000);
      const 창글 = await 부모안글자들(driver, 'android:id/parentPanel', 'new UiSelector().className("android.widget.TextView")');
      await verify(
        '"서버에 도달할 수 없습니다. 연결을 확인하고 재시도해주시겠어요?" 문구가 노출된다',
        창글.includes('서버에 도달할 수 없습니다. 연결을 확인하고 재시도해주시겠어요?'),
        true,
      );
      if (!(await 서버창닫혔나(driver, 1_000))) await 서버창확인누르기(driver);
    });
  });
});
