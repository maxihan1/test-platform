import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 꾸러미 } from './helpers/app.helper.js';
import { 시작화면열기 } from './helpers/start.helper.js';
import { 공유받기화면 } from './pages/share-receive.page.js';
import { 시작화면 } from './pages/start.page.js';

const FN_LINK_005 = defineCase({
  tcId: 'MDA-FN-LINK-005',
  name: '[시작 화면] 화면 로그인 없이 링크 https://mastodon.social/@Mastodon 진입 시 앱 시작 화면이 바뀌지 않고 그대로 표시된다',
  platforms: ['android'],
  precondition: ['로그인 계정 없음 상태; 앱 시작 화면'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-023',
  name: '로그인 없이 — 로그인 계정이 없는 앱으로 공유 · 링크 · 서버 주소를 열어 본다',
  platforms: ['android'],
  precondition: ['로그아웃 상태'],
  cases: [FN_LINK_005],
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
});
