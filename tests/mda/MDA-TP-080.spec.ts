import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 될때까지 } from '@platform/kit/parts';
import { z } from 'zod';

import { 로그인서버고르고다음, 서버고르기맞추기, 서버창닫혔나, 서버창확인누르기, 앱안브라우저떴나 } from './helpers/signup.helper.js';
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

const FN_SERVER_015 = defineCase({
  tcId: 'MDA-FN-SERVER-015',
  name: '[서버 고르기] 화면 서버 입력칸에 응답하지 않는 서버 주소 입력 후 [다음] 버튼 선택 시 [오류] 창이 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 로그인 경로 [돌아오신 것을 환영합니다] 화면'],
  techniques: ['동등 분할'],
  held: '보류 — 접속이 안 되는 서버 — 응답하지 않는 주소를 넣으면 서버 카드가 "서버 정보 받아오는 중..." 에 머물고 [다음] 버튼이 꺼진 채라 누를 수 없다 (해 본 것: 20261205104920164-서버칸응답없는주소.json · 10.255.255.1 입력 1번)',
  params: z.object({
    서버주소: z.string().describe('응답하지 않는 서버 주소 — 접속은 되지만 응답이 없는 호스트').optional(),
  }),
  expected: null,
});

const FN_SERVER_012 = defineCase({
  tcId: 'MDA-FN-SERVER-012',
  name: '[서버 고르기] 화면 서버 입력칸에 한글 도메인 입력 시 변환된 도메인의 서버 카드가 표시된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 로그인 경로 [돌아오신 것을 환영합니다] 화면'],
  held: '보류 — 국제 도메인 서버 — 한글 도메인을 쓰는 마스토돈 서버가 없다. "마스토돈.한국" 을 넣으면 서버 카드가 "오류" 로 뜬다 (해 본 것: 20261205104755051-서버칸한글도메인.json · 한글 도메인 입력 1번)',
  params: z.object({
    한글도메인: z.string().describe('한글 도메인 — 마스토돈 서버가 도는 한글 도메인').optional(),
  }),
  expected: null,
});

const FN_SERVER_021 = defineCase({
  tcId: 'MDA-FN-SERVER-021',
  name: '[서버 고르기] 화면 서버 정보에 401 을 주는 서버 입력 후 [다음] 버튼 선택 시 앱 안 브라우저 창이 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 로그인 경로 [돌아오신 것을 환영합니다] 화면'],
  held: '보류 — 비공개 연합 서버 — 서버 정보에 401 로 응답하는 서버가 없다. 대상 서버는 서버 정보를 정상으로 응답한다 (해 본 것: 20261205105147834-서버칸401서버.json · 서버 주소 입력 1번)',
  params: z.object({
    서버주소: z.string().describe('서버 정보에 401 을 주는 서버 주소 — 비공개 연합 마스토돈 서버').optional(),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-080',
  name: '로그인 경로 — 잘못된 서버 주소로 다음을 눌러 오류 창을 본다',
  platforms: ['android'],
  precondition: ['로그아웃 상태'],
  cases: [FN_SERVER_013, FN_SERVER_014, FN_SERVER_015, FN_SERVER_012, FN_SERVER_021],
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

  await test.case(FN_SERVER_015, async ({ params }) => {
    await test.step('서버 입력칸에 응답하지 않는 서버 주소 입력 후 [다음] 버튼 선택', async () => {
      await verify('[서버 고르기] 화면이 노출된다', await 로그인경로로(), true, { blocker: true });
      await 로그인서버고르고다음(driver, params.서버주소 ?? '');
      const 창글 = await 서버.창글모두(60_000);
      await verify('[오류] 창이 노출된다', 창글.includes('오류'), true);
      await verify('"는 마스토돈 서버인 것 같지 않습니다." 가 든 문구가 노출된다', 창글.some((글) => 글.includes('는 마스토돈 서버인 것 같지 않습니다.')), true);
      await verify('통신 오류 문구가 노출되지 않는다', 창글.some((글) => 글.includes('서버에 도달할 수 없습니다')), false);
    });
  });

  await test.case(FN_SERVER_012, async ({ params }) => {
    await test.step('서버 입력칸에 한글 도메인 입력', async () => {
      await verify('[서버 고르기] 화면이 노출된다', await 로그인경로로(), true, { blocker: true });
      const 한글 = params.한글도메인 ?? '';
      const 변환 = new URL(`https://${한글}`).hostname;
      await 서버.서버칸적기(한글);
      await 될때까지(driver, async () => (await 서버.서버이름들()).includes(변환), 15_000);
      await verify('변환된 도메인의 서버 카드가 표시된다', (await 서버.서버이름들()).includes(변환), true);
    });
  });

  await test.case(FN_SERVER_021, async ({ params }) => {
    await test.step('서버 정보에 401 을 주는 서버 입력 후 [다음] 버튼 선택', async () => {
      await verify('[서버 고르기] 화면이 노출된다', await 로그인경로로(), true, { blocker: true });
      await 로그인서버고르고다음(driver, params.서버주소 ?? '');
      await verify('앱 안 브라우저 창이 노출된다', await 앱안브라우저떴나(driver), true);
    });
  });
});
