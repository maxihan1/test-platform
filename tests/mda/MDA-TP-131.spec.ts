import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인서버고르고다음, 서버고르기맞추기, 앱안브라우저떴나 } from './helpers/signup.helper.js';
import { 시작화면열기 } from './helpers/start.helper.js';

const FN_LOGIN_013 = defineCase({
  tcId: 'MDA-FN-LOGIN-013',
  name: '[앱 안 브라우저] 화면 이메일 확인 대기 계정으로 웹 로그인 시 앱 화면으로 돌아오지 않는다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 로그인 경로 [다음] 선택 후 앱 안 브라우저 창 진입 상태'],
  held: '보류 — 다른 앱 로그인 — Chrome 안에서 웹 로그인과 승인을 끝까지 해야 확인된다',
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-131',
  name: '이메일 확인 대기 계정으로 웹 로그인해 앱으로 돌아오는지 본다',
  platforms: ['android'],
  precondition: ['로그아웃 상태'],
  cases: [FN_LOGIN_013],
});

test(procedure, async ({ driver }) => {
  await test.cleanup('치울 것 없음', async () => {});

  await test.step('시작 화면 진입', async () => {
    await 시작화면열기(driver);
  });

  await test.case(FN_LOGIN_013, async () => {
    await test.step('이메일 확인 대기 계정으로 웹 로그인', async () => {
      if (!(await 앱안브라우저떴나(driver, 2_000))) {
        await 서버고르기맞추기(driver, '로그인');
        await 로그인서버고르고다음(driver, 'mastodon.maxihan.com');
      }
      await verify('[앱 안 브라우저] 화면이 노출된다', await 앱안브라우저떴나(driver), true, { blocker: true });
      await verify('앱 화면으로 돌아오지 않는다', await 앱안브라우저떴나(driver, 2_000), true);
    });
  });
});
