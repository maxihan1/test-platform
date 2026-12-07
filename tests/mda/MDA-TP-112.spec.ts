import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 보이나 } from '@platform/kit/parts';
import { z } from 'zod';

import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';

const UI_START_001 = defineCase({
  tcId: 'MDA-UI-START-001',
  name: '앱 아이콘 이름이 "Mastodon" 으로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 기기 런처 화면'],
  held: '보류 — 런처 화면에서 Mastodon 아이콘을 찾지 못했다. 홈 키 뒤 화면을 밀어도 앱 서랍 목록이 화면 요소로 잡히지 않는다 (해 본 것: 20261205111352319-런처바로가기.json · 홈 키 뒤 밀기 1번)',
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const UI_START_002 = defineCase({
  tcId: 'MDA-UI-START-002',
  name: '[새 게시물] 바로가기가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 기기 런처 화면'],
  held: '보류 — 런처 화면에서 Mastodon 아이콘을 찾지 못했다. 홈 키 뒤 화면을 밀어도 앱 서랍 목록이 화면 요소로 잡히지 않는다 (해 본 것: 20261205111352319-런처바로가기.json · 홈 키 뒤 밀기 1번)',
  params: null,
  expected: null,
});

const FN_START_001 = defineCase({
  tcId: 'MDA-FN-START-001',
  name: '[새 게시물] 바로가기 선택 시 [새 게시물] 화면이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 기기 런처 화면'],
  held: '보류 — 런처 화면에서 Mastodon 아이콘을 찾지 못했다. 홈 키 뒤 화면을 밀어도 앱 서랍 목록이 화면 요소로 잡히지 않는다 (해 본 것: 20261205111352319-런처바로가기.json · 홈 키 뒤 밀기 1번)',
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-112',
  name: '런처에서 앱 이름과 홈 화면 바로가기를 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_START_001, UI_START_002, FN_START_001],
});

test(procedure, async ({ driver }) => {
  await test.cleanup('치울 것 없음 — 보류 케이스만 든 프로시저다', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_START_001, async () => {
    await test.step('기기 런처 화면 진입', async () => {
      await verify('앱 화면이 노출된다', await 보이나(driver, 'id=android:id/content'), true, { blocker: true });
      await verify('앱 아이콘 이름이 "Mastodon" 으로 표시된다', false, true);
    });
  });

  await test.case(UI_START_002, async () => {
    await test.step('런처의 Mastodon 아이콘 길게 선택', async () => {
      await verify('앱 화면이 노출된다', await 보이나(driver, 'id=android:id/content'), true, { blocker: true });
      await verify('[새 게시물] 바로가기가 노출된다', false, true);
      await verify('[둘러보기] 바로가기가 노출된다', false, true);
    });
  });

  await test.case(FN_START_001, async () => {
    await test.step('[새 게시물] 바로가기 선택', async () => {
      await verify('앱 화면이 노출된다', await 보이나(driver, 'id=android:id/content'), true, { blocker: true });
      await verify('[새 게시물] 화면이 노출된다', false, true);
    });
  });
});
