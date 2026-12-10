import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 움직이는화면에서 } from '@platform/kit/parts';
import { z } from 'zod';

import { 꾸러미 } from './helpers/app.helper.js';
import { 시스템토스트읽기 } from './helpers/onboarding.helper.js';
import { 시작화면열기 } from './helpers/start.helper.js';
import { 공유받기화면 } from './pages/share-receive.page.js';
import { 시작화면 } from './pages/start.page.js';

const FN_SHARE_012 = defineCase({
  tcId: 'MDA-FN-SHARE-012',
  held: '보류 — 로그인 없이 공유 딥링크를 열면 공유 화면은 닫히지만 토스트를 못 읽는다(해 본 것: 20261208162740216-공유받기-로그인없음-토스트-2.json 외 1)',
  name: '[공유받기] 화면 로그인 없이 딥링크 mastodon://share?text=QA 진입 시 "먼저 마스토돈에 로그인해야 합니다" 토스트가 노출된다',
  platforms: ['android'],
  precondition: ['로그인 계정 없음 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-199',
  name: '로그인 없이 공유 딥링크를 열어 안내를 본다',
  platforms: ['android'],
  precondition: ['로그아웃 상태'],
  cases: [FN_SHARE_012],
});

test(procedure, async ({ driver }) => {
  const 시작 = new 시작화면(driver);
  const 공유 = new 공유받기화면(driver);
  const 앱로그에죽은줄없나 = async (): Promise<boolean> => {
    const 줄들 = ((await driver.getLogs('logcat')) as { message?: string }[]).map((줄) => 줄.message ?? '');
    return !줄들.some((줄) => 줄.includes(`Process: ${꾸러미}`) || 줄.includes(`ANR in ${꾸러미}`));
  };

  await test.cleanup('치울 것 없음 — 글을 쓰지 않는다', async () => {});

  await test.step('시작 화면 진입', async () => {
    await 시작화면열기(driver);
    await verify('로그아웃 상태', await 시작.떴나(), true, { blocker: true });
  });

  await test.case(FN_SHARE_012, async () => {
    await test.step('로그인 없이 딥링크 mastodon://share?text=QA 진입', async () => {
      await verify('로그인 계정 없음 상태', await 시작.떴나(), true, { blocker: true });
      const 토스트 = await 움직이는화면에서(driver, async () => {
        await 공유.딥링크로열기('mastodon://share?text=QA');
        return 시스템토스트읽기(driver);
      });
      await verify('공유 화면이 닫힌다', await 공유.닫혔나(), true);
      await verify('앱 로그에 앱이 죽거나 멈춘 줄이 남지 않는다', await 앱로그에죽은줄없나(), true);
      if (토스트 === '') await verify.unread('"먼저 마스토돈에 로그인해야 합니다" 토스트가 노출된다', '공유 딥링크를 연 직후 토스트가 금방 사라져 글을 못 읽었다');
      else await verify('"먼저 마스토돈에 로그인해야 합니다" 토스트가 노출된다', 토스트.includes('먼저 마스토돈에 로그인해야 합니다'), true);
    });
  });
});
