import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인서버고르고다음, 서버고르기맞추기, 서버창닫혔나, 서버창확인누르기 } from './helpers/signup.helper.js';
import { 시작화면열기 } from './helpers/start.helper.js';
import { 서버고르기화면 } from './pages/server-pick.page.js';

const FN_SERVER_013 = defineCase({
  tcId: 'MDA-FN-SERVER-013',
  name: '[서버 고르기] 화면 서버 입력칸에 "example.com" 입력 후 [다음] 버튼 선택 시 [오류] 창이 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 로그인 경로 [돌아오신 것을 환영합니다] 화면'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_SERVER_014 = defineCase({
  tcId: 'MDA-FN-SERVER-014',
  name: '[서버 고르기] 화면 서버 입력칸에 "qa-nohost.invalid" 입력 후 [다음] 버튼 선택 시 [오류] 창이 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 로그인 경로 [돌아오신 것을 환영합니다] 화면'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-080',
  name: '로그인 경로 — 잘못된 서버 주소로 다음을 눌러 오류 창을 본다',
  platforms: ['android'],
  precondition: ['로그아웃 상태'],
  cases: [FN_SERVER_013, FN_SERVER_014],
});

test(procedure, async ({ driver }) => {
  const 서버 = new 서버고르기화면(driver);

  const 로그인경로로 = async (): Promise<boolean> => {
    if (!(await 서버창닫혔나(driver, 1_000))) await 서버창확인누르기(driver);
    await 서버고르기맞추기(driver, '로그인');
    return 서버.로그인경로떴나();
  };

  await test.cleanup('치울 것 없음', async () => {});

  await test.step('시작 화면 진입', async () => {
    await 시작화면열기(driver);
  });

  await test.case(FN_SERVER_013, async () => {
    await test.step('서버 입력칸에 "example.com" 입력 후 [다음] 버튼 선택', async () => {
      await verify('[서버 고르기] 화면이 노출된다', await 로그인경로로(), true, { blocker: true });
      await 로그인서버고르고다음(driver, 'example.com');
      const 창글 = await 서버.창글모두();
      await verify('[오류] 창이 노출된다', 창글.includes('오류'), true);
      await verify('"는 마스토돈 서버인 것 같지 않습니다." 가 든 문구가 노출된다', 창글.some((글) => 글.includes('는 마스토돈 서버인 것 같지 않습니다.')), true);
      await verify('통신 오류 문구가 노출되지 않는다', 창글.some((글) => 글.includes('서버에 도달할 수 없습니다')), false);
    });
    await test.step('[오류] 창 [확인] 버튼 선택', async () => {
      await 서버창확인누르기(driver);
      await verify('[오류] 창이 닫힌다', await 서버창닫혔나(driver), true);
    });
  });

  await test.case(FN_SERVER_014, async () => {
    await test.step('서버 입력칸에 "qa-nohost.invalid" 입력 후 [다음] 버튼 선택', async () => {
      await verify('[서버 고르기] 화면이 노출된다', await 로그인경로로(), true, { blocker: true });
      await 로그인서버고르고다음(driver, 'qa-nohost.invalid');
      const 창글 = await 서버.창글모두();
      await verify('[오류] 창이 노출된다', 창글.includes('오류'), true);
      await verify('"는 마스토돈 서버인 것 같지 않습니다." 가 든 문구가 노출된다', 창글.some((글) => 글.includes('는 마스토돈 서버인 것 같지 않습니다.')), true);
      await verify('통신 오류 문구가 노출되지 않는다', 창글.some((글) => 글.includes('서버에 도달할 수 없습니다')), false);
    });
  });
});
