import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 될때까지 } from '@platform/kit/parts';
import { z } from 'zod';

import { 누르기 } from './helpers/app.helper.js';
import { 서버고르기맞추기 } from './helpers/signup.helper.js';
import { 시작화면열기 } from './helpers/start.helper.js';
import { 서버고르기화면 } from './pages/server-pick.page.js';
import { 시작화면 } from './pages/start.page.js';

const FN_START_006 = defineCase({
  tcId: 'MDA-FN-START-006',
  name: '[시작] 화면 [로그인] 버튼 선택 시 [돌아오신 것을 환영합니다] 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [시작] 화면'],
  params: z.object({}),
  expected: null,
});

const UI_SERVER_001 = defineCase({
  tcId: 'MDA-UI-SERVER-001',
  name: '"돌아오신 것을 환영합니다" 제목이 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 로그인 경로 [돌아오신 것을 환영합니다] 화면'],
  params: z.object({}),
  expected: null,
});

const UI_SERVER_003 = defineCase({
  tcId: 'MDA-UI-SERVER-003',
  name: '서버 입력칸에 "서버 URL" 힌트가 표시된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 로그인 경로 [돌아오신 것을 환영합니다] 화면'],
  params: z.object({}),
  expected: null,
});

const UI_SERVER_006 = defineCase({
  tcId: 'MDA-UI-SERVER-006',
  name: '필터 칩이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 로그인 경로 [돌아오신 것을 환영합니다] 화면'],
  params: z.object({}),
  expected: null,
});

const UI_SERVER_008 = defineCase({
  tcId: 'MDA-UI-SERVER-008',
  name: '서버 목록에 "mastodon.social" 이 표시된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 로그인 경로 [돌아오신 것을 환영합니다] 화면; 서버 입력칸 빈 상태'],
  params: z.object({}),
  expected: null,
});

const FN_SERVER_003 = defineCase({
  tcId: 'MDA-FN-SERVER-003',
  name: '[서버 고르기] 화면 서버 입력칸에 "mastodon" 입력 시 서버 목록에 "mastodon.social" 이 표시된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 로그인 경로 [돌아오신 것을 환영합니다] 화면'],
  params: z.object({}),
  expected: null,
});

const FN_SERVER_006 = defineCase({
  tcId: 'MDA-FN-SERVER-006',
  name: '[서버 고르기] 화면 서버 입력칸에 "maxihan" 입력 후 1초 대기 시 서버 목록에 "maxihan" 서버 카드가 노출되지 않는다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 로그인 경로 [돌아오신 것을 환영합니다] 화면'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_SERVER_005 = defineCase({
  tcId: 'MDA-FN-SERVER-005',
  name: '[서버 고르기] 화면 서버 입력칸에 "mastodon.maxihan.com" 입력 후 1초 대기 시 서버 목록 맨 위에 "mastodon.maxihan.com" 카드가 표시된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 로그인 경로 [돌아오신 것을 환영합니다] 화면'],
  params: z.object({}),
  expected: null,
});

const FN_SERVER_009 = defineCase({
  tcId: 'MDA-FN-SERVER-009',
  name: '[서버 고르기] 화면 서버 입력칸에 "https://mastodon.maxihan.com/about" 입력 시 서버 목록 맨 위 카드에 "mastodon.maxihan.com" 이 표시된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 로그인 경로 [돌아오신 것을 환영합니다] 화면'],
  params: z.object({}),
  expected: null,
});

const FN_SERVER_010 = defineCase({
  tcId: 'MDA-FN-SERVER-010',
  name: '[서버 고르기] 화면 서버 입력칸에 "MASTODON.MAXIHAN.COM" 입력 시 서버 목록 맨 위 카드에 "mastodon.maxihan.com" 이 표시된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 로그인 경로 [돌아오신 것을 환영합니다] 화면'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-078',
  name: '로그인 경로 서버 고르기 — 화면 모양을 보고 서버 주소를 넣어 본다',
  platforms: ['android'],
  precondition: ['로그아웃 상태'],
  cases: [FN_START_006, UI_SERVER_001, UI_SERVER_003, UI_SERVER_006, UI_SERVER_008, FN_SERVER_003, FN_SERVER_006, FN_SERVER_005, FN_SERVER_009, FN_SERVER_010],
});

test(procedure, async ({ driver }) => {
  const 시작 = new 시작화면(driver);
  const 서버 = new 서버고르기화면(driver);

  const 맨위서버가될때까지 = async (이름: string): Promise<string> => {
    await 될때까지(driver, async () => (await 서버.맨위서버이름읽기(2_000)) === 이름, 15_000);
    return 서버.맨위서버이름읽기();
  };

  await test.cleanup('치울 것 없음', async () => {});

  await test.step('시작 화면 진입', async () => {
    await 시작화면열기(driver);
  });

  await test.case(FN_START_006, async () => {
    await test.step('[로그인] 버튼 선택', async () => {
      await verify('[시작] 화면 [다른 서버 선택하기] 버튼이 노출된다', await 시작.떴나(), true, { blocker: true });
      await 누르기(driver, 시작화면.로그인버튼);
      await verify('[돌아오신 것을 환영합니다] 화면으로 이동한다', await 서버.로그인경로떴나(), true);
    });
  });

  await test.case(UI_SERVER_001, async () => {
    await test.step('로그인 경로 서버 고르기 화면 진입', async () => {
      await 서버고르기맞추기(driver, '로그인');
      await verify('[서버 고르기] 화면이 노출된다', await 서버.로그인경로떴나(), true, { blocker: true });
      await verify('"돌아오신 것을 환영합니다" 제목이 노출된다', await 서버.제목읽기(), '돌아오신 것을 환영합니다');
      await verify('"계정을 생성한 서버에 로그인하세요." 문구가 노출된다', await 서버.로그인안내읽기(), '계정을 생성한 서버에 로그인하세요.');
    });
  });

  await test.case(UI_SERVER_003, async () => {
    await test.step('로그인 경로 서버 입력칸 영역 진입', async () => {
      await 서버고르기맞추기(driver, '로그인');
      await verify('[서버 고르기] 화면이 노출된다', await 서버.로그인경로떴나(), true, { blocker: true });
      await 서버.서버칸비우기();
      await verify('서버 입력칸에 "서버 URL" 힌트가 표시된다', await 서버.서버칸읽기(), '서버 URL');
    });
  });

  await test.case(UI_SERVER_006, async () => {
    await test.step('로그인 경로 입력칸 아래 영역 진입', async () => {
      await 서버고르기맞추기(driver, '로그인');
      await verify('[서버 고르기] 화면이 노출된다', await 서버.로그인경로떴나(), true, { blocker: true });
      await verify('필터 칩이 노출되지 않는다', await 서버.필터칩있나(), false);
    });
  });

  await test.case(UI_SERVER_008, async () => {
    await test.step('로그인 경로 서버 목록 영역 진입', async () => {
      await 서버고르기맞추기(driver, '로그인');
      await verify('[서버 고르기] 화면이 노출된다', await 서버.로그인경로떴나(), true, { blocker: true });
      await 서버.서버칸비우기();
      await 될때까지(driver, async () => (await 서버.서버이름들()).includes('mastodon.social'), 15_000);
      const 이름들 = await 서버.서버이름들();
      await verify('서버 목록에 "mastodon.social" 이 표시된다', 이름들.includes('mastodon.social'), true);
      await verify('서버 목록에 "mastodon.online" 이 표시된다', 이름들.includes('mastodon.online'), true);
      await verify('서버 목록에 "staging.mastodon.social" 이 표시된다', 이름들.includes('staging.mastodon.social'), true);
    });
  });

  await test.case(FN_SERVER_003, async () => {
    await test.step('서버 입력칸에 "mastodon" 입력', async () => {
      await 서버고르기맞추기(driver, '로그인');
      await verify('[서버 고르기] 화면이 노출된다', await 서버.로그인경로떴나(), true, { blocker: true });
      await 서버.서버칸적기('mastodon');
      await 될때까지(driver, async () => (await 서버.서버이름들()).includes('mastodon.social'), 15_000);
      await verify('서버 목록에 "mastodon.social" 이 표시된다', (await 서버.서버이름들()).includes('mastodon.social'), true);
    });
  });

  await test.case(FN_SERVER_006, async () => {
    await test.step('서버 입력칸에 "maxihan" 입력 후 1초 대기', async () => {
      await 서버고르기맞추기(driver, '로그인');
      await verify('[서버 고르기] 화면이 노출된다', await 서버.로그인경로떴나(), true, { blocker: true });
      await 서버.서버칸적기('maxihan');
      const 나타남 = await 될때까지(driver, async () => (await 서버.서버이름들()).includes('maxihan'), 3_000);
      await verify('서버 목록에 "maxihan" 서버 카드가 노출되지 않는다', 나타남, false);
    });
  });

  await test.case(FN_SERVER_005, async () => {
    await test.step('서버 입력칸에 "mastodon.maxihan.com" 입력 후 1초 대기', async () => {
      await 서버고르기맞추기(driver, '로그인');
      await verify('[서버 고르기] 화면이 노출된다', await 서버.로그인경로떴나(), true, { blocker: true });
      await 서버.서버칸적기('mastodon.maxihan.com');
      await verify('서버 목록 맨 위에 "mastodon.maxihan.com" 카드가 표시된다', await 맨위서버가될때까지('mastodon.maxihan.com'), 'mastodon.maxihan.com');
    });
  });

  await test.case(FN_SERVER_009, async () => {
    await test.step('서버 입력칸에 "https://mastodon.maxihan.com/about" 입력', async () => {
      await 서버고르기맞추기(driver, '로그인');
      await verify('[서버 고르기] 화면이 노출된다', await 서버.로그인경로떴나(), true, { blocker: true });
      await 서버.서버칸적기('https://mastodon.maxihan.com/about');
      await verify('서버 목록 맨 위 카드에 "mastodon.maxihan.com" 이 표시된다', await 맨위서버가될때까지('mastodon.maxihan.com'), 'mastodon.maxihan.com');
    });
  });

  await test.case(FN_SERVER_010, async () => {
    await test.step('서버 입력칸에 "MASTODON.MAXIHAN.COM" 입력', async () => {
      await 서버고르기맞추기(driver, '로그인');
      await verify('[서버 고르기] 화면이 노출된다', await 서버.로그인경로떴나(), true, { blocker: true });
      await 서버.서버칸적기('MASTODON.MAXIHAN.COM');
      await verify('서버 목록 맨 위 카드에 "mastodon.maxihan.com" 이 표시된다', await 맨위서버가될때까지('mastodon.maxihan.com'), 'mastodon.maxihan.com');
    });
  });
});
