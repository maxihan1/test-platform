import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 앱다시켜기, 클립보드쓰기, 폰상태에서 } from '@platform/kit/parts';
import { z } from 'zod';

import { 꾸러미 } from './helpers/app.helper.js';
import { 시작화면열기 } from './helpers/start.helper.js';
import { 시작화면 } from './pages/start.page.js';

const FN_START_003 = defineCase({
  tcId: 'MDA-FN-START-003',
  name: '[시작] 화면 통신 끊긴 채 앱 실행 시 기본 서버 버튼에 "mastodon.social" 이 표시된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 통신 끊김 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-087',
  name: '통신을 끊은 채 앱을 켜 기본 서버 버튼을 본다',
  platforms: ['android'],
  precondition: ['로그아웃 상태'],
  cases: [FN_START_003],
});

test(procedure, async ({ driver }) => {
  const 시작 = new 시작화면(driver);

  await test.cleanup('클립보드에 남은 초대 링크 비우기', async () => {
    await 클립보드쓰기(driver, '-');
  });

  await test.step('시작 화면 진입', async () => {
    await 시작화면열기(driver);
  });

  await test.case(FN_START_003, async () => {
    await test.step('통신 끊긴 채 앱 실행', async () => {
      await verify('[시작] 화면 [다른 서버 선택하기] 버튼이 노출된다', await 시작.떴나(), true, { blocker: true });
      const 버튼글 = await 폰상태에서(driver, { 네트워크: '끊김' }, async () => {
        await 앱다시켜기(driver, 꾸러미);
        return 시작.기본서버버튼읽기(30_000);
      });
      await verify('기본 서버 버튼에 "mastodon.social" 이 표시된다', 버튼글.includes('mastodon.social'), true);
    });
  });
});
