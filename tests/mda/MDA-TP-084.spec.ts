import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 될때까지 } from '@platform/kit/parts';
import { z } from 'zod';

import { 가입단계열기, 로그인서버고르고다음, 서버고르기맞추기, 서버안내창보이나, 서버창글들, 서버창닫혔나, 서버창확인누르기, 진행창글읽기 } from './helpers/signup.helper.js';
import { 시작화면열기 } from './helpers/start.helper.js';
import { 개인정보화면 } from './pages/privacy-policy.page.js';
import { 서버고르기화면 } from './pages/server-pick.page.js';
import { 서버규칙화면 } from './pages/server-rules.page.js';
import { 계정만들기화면 } from './pages/signup.page.js';

const FN_START_016 = defineCase({
  tcId: 'MDA-FN-START-016',
  name: '가입 경로 [서버 고르기] 화면 서버 입력칸에 "mastodon.maxihan.com" 입력 후 1초 대기 시 서버 목록 맨 위에 "mastodon.maxihan.com" 카드가 표시된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 가입 경로 서버 고르기 화면'],
  held: '보류 — 디바이스 실행 4회 내내 Fail(서버 목록 맨 위에 "mastodon.maxihan.com" 카드가 표시된다) (해 본 것: 20261206040417472-가입-서버칸-칩.json · 서버 칸에 키보드로 주소 치기 1번 · 칩 누르기 1번)',
  params: z.object({}),
  expected: null,
});

const FN_SERVER_025 = defineCase({
  tcId: 'MDA-FN-SERVER-025',
  name: '[서버 고르기] 화면 서버 입력칸에 "https://mastodon.maxihan.com/invite/qanocode0" 입력 후 [다음] 버튼 선택 시 "유효하지 않은 초대 링크" 안내 창이 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 가입 경로 서버 고르기 화면'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_SERVER_007 = defineCase({
  tcId: 'MDA-FN-SERVER-007',
  name: '[서버 고르기] 화면 가입 경로 [다음] 버튼 선택 시 진행 창이 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 가입 경로 서버 고르기 화면; 서버 입력칸에 "https://mastodon.maxihan.com/invite/qajoinmt" 입력 상태'],
  held: '보류 — 3번 수정해 실행해도 같은 줄로 Fail(진행 창이 노출된다) (해 본 것: 20261206032039536-로그아웃-서버칸-공유-1.json · 서버 칸에 주소 넣고 [다음] · 완료 키 각 2번)',
  params: z.object({
    초대링크: z.string().min(1).describe('서버 입력칸에 넣을 초대 링크 — 이 서버에서 쓸 수 있는 초대 링크').default('https://mastodon.maxihan.com/invite/qajoinmt'),
  }),
  expected: null,
});

const FN_SERVER_008 = defineCase({
  tcId: 'MDA-FN-SERVER-008',
  name: '[서버 고르기] 화면 키보드 완료 키 입력 시 진행 창이 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 가입 경로 서버 고르기 화면; 서버 입력칸에 "https://mastodon.maxihan.com/invite/qajoinmt" 입력 상태'],
  held: '보류 — 3번 수정해 실행해도 같은 줄로 Fail(진행 창이 노출된다) (해 본 것: 20261206032039536-로그아웃-서버칸-공유-1.json · 서버 칸에 주소 넣고 [다음] · 완료 키 각 2번)',
  params: z.object({
    초대링크: z.string().min(1).describe('서버 입력칸에 넣을 초대 링크 — 이 서버에서 쓸 수 있는 초대 링크').default('https://mastodon.maxihan.com/invite/qajoinmt'),
  }),
  expected: null,
});

const FN_SERVER_019 = defineCase({
  tcId: 'MDA-FN-SERVER-019',
  name: '[서버 고르기] 화면 [당신의 개인정보] 화면 [동의합니다] 버튼 선택 시 앱 안 [계정 만들기] 화면이 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 초대 링크로 들어온 [당신의 개인정보] 화면'],
  params: z.object({
    초대링크: z.string().describe('가입 초대 링크 — 이 서버에서 쓸 수 있는 초대 링크').default('https://mastodon.maxihan.com/invite/qajoinmt'),
  }),
  expected: null,
});

const FN_SERVER_017 = defineCase({
  tcId: 'MDA-FN-SERVER-017',
  name: '[서버 고르기] 화면 가입이 닫힌 서버 선택 후 [다음] 버튼 선택 시 "이 서버는 가입이 막혀 있는 상태입니다." 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 가입 경로 서버 고르기 화면'],
  techniques: ['동등 분할'],
  held: '보류 — 어드민 키 없음 — 가입이 닫힌 서버 상태는 서버 가입 설정을 관리 API 로만 변경할 수 있는데 대상 서버 줄에 어드민 키가 없다',
  params: z.object({
    서버주소: z.string().describe('가입이 닫힌 서버 주소 — 가입을 막아 둔 마스토돈 서버').optional(),
  }),
  expected: null,
});

const FN_SERVER_018 = defineCase({
  tcId: 'MDA-FN-SERVER-018',
  name: '[서버 고르기] 화면 초대만 받는 서버 선택 후 [다음] 버튼 선택 시 [초대 링크 입력하기] 창이 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 가입 경로 서버 고르기 화면'],
  techniques: ['동등 분할'],
  held: '보류 — 어드민 키 없음 — 가입이 닫힌 서버 상태는 서버 가입 설정을 관리 API 로만 변경할 수 있는데 대상 서버 줄에 어드민 키가 없다',
  params: z.object({
    서버주소: z.string().describe('초대만 받는 서버 주소 — 초대로만 가입받는 마스토돈 서버').optional(),
  }),
  expected: null,
});

const FN_SERVER_024 = defineCase({
  tcId: 'MDA-FN-SERVER-024',
  name: '[서버 고르기] 화면 초대 링크 입력칸에 만료된 초대 링크 입력 후 창의 확인 버튼 선택 시 입력칸 아래 "이 초대 링크는 만료되었습니다." 문구가 빨간색으로 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 가입 경로 서버 고르기 화면; [초대 링크 입력하기] 창'],
  techniques: ['동등 분할'],
  held: '보류 — 만료된 초대 코드 — 만료된 초대 링크를 미리 만들어 둘 길이 없다. 없는 코드를 넣으면 "이 초대 링크는 유효하지 않습니다." 만 뜬다 (해 본 것: 20261205105312903-초대링크만료.json · 없는 초대 코드 입력 1번)',
  params: z.object({
    만료링크: z.string().describe('만료된 초대 링크 — 이 서버에서 만료된 초대 링크').optional(),
  }),
  expected: null,
});

const FN_SERVER_026 = defineCase({
  tcId: 'MDA-FN-SERVER-026',
  name: '[서버 고르기] 화면 서버 입력칸에 만료된 초대 링크 입력 후 [다음] 버튼 선택 시 "만료된 초대 링크" 안내 창이 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 가입 경로 서버 고르기 화면'],
  techniques: ['동등 분할'],
  held: '보류 — 만료된 초대 코드 — 만료된 초대 링크를 미리 만들어 둘 길이 없다. 없는 코드를 넣으면 "이 초대 링크는 유효하지 않습니다." 만 뜬다 (해 본 것: 20261205105312903-초대링크만료.json · 없는 초대 코드 입력 1번)',
  params: z.object({
    만료링크: z.string().describe('만료된 초대 링크 — 이 서버에서 만료된 초대 링크').optional(),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-084',
  name: '가입 경로 — 서버 입력 칸에 초대 링크를 넣고 다음 단계로 간다',
  platforms: ['android'],
  precondition: ['로그아웃 상태'],
  cases: [FN_SERVER_025, FN_SERVER_019, FN_START_016, FN_SERVER_007, FN_SERVER_008, FN_SERVER_017, FN_SERVER_018, FN_SERVER_024, FN_SERVER_026],
});

test(procedure, async ({ driver }) => {
  const 서버 = new 서버고르기화면(driver);

  const 가입경로로 = async (): Promise<boolean> => {
    if (!(await 서버창닫혔나(driver, 1_000))) await 서버창확인누르기(driver);
    await 서버고르기맞추기(driver, '가입');
    return 서버.가입경로떴나();
  };

  await test.cleanup('치울 것 없음', async () => {});

  await test.step('시작 화면 진입', async () => {
    await 시작화면열기(driver);
  });

  await test.case(FN_SERVER_025, async () => {
    await test.step('서버 입력칸에 "https://mastodon.maxihan.com/invite/qanocode0" 입력 후 [다음] 버튼 선택', async () => {
      await verify('[서버 고르기] 화면이 노출된다', await 가입경로로(), true, { blocker: true });
      await 서버.서버칸적기('https://mastodon.maxihan.com/invite/qanocode0');
      if (!(await 될때까지(driver, async () => 서버.다음켜졌나(), 5_000))) {
        const 맨위 = await 서버.맨위서버이름읽기();
        if (맨위 !== '') await 서버.서버카드누르기(맨위);
      }
      await 서버.다음누르기();
      const 창글 = await 서버창글들(driver);
      await verify('"유효하지 않은 초대 링크" 안내 창이 노출된다', 창글.some((글) => 글.includes('유효하지 않은 초대 링크')), true);
    });
  });

  await test.case(FN_SERVER_019, async ({ params }) => {
    await test.step('[당신의 개인정보] 화면 [동의합니다] 버튼 선택', async () => {
      if (!(await 서버창닫혔나(driver, 1_000))) await 서버창확인누르기(driver);
      await 가입단계열기(driver, '당신의 개인정보', params.초대링크);
      const 개인정보 = new 개인정보화면(driver);
      await verify('[당신의 개인정보] 화면이 노출된다', await 개인정보.떴나(), true, { blocker: true });
      await 개인정보.동의누르기();
      await verify('앱 안 [계정 만들기] 화면이 노출된다', await new 계정만들기화면(driver).떴나(), true);
    });
  });

  await test.case(FN_START_016, async () => {
    await test.step('서버 입력칸에 "mastodon.maxihan.com" 입력 후 1초 대기', async () => {
      await verify('[서버 고르기] 화면이 노출된다', await 가입경로로(), true, { blocker: true });
      await 서버.서버칸적기('mastodon.maxihan.com');
      await 될때까지(driver, async () => (await 서버.맨위서버이름읽기(2_000)) === 'mastodon.maxihan.com', 15_000);
      await verify('서버 목록 맨 위에 "mastodon.maxihan.com" 카드가 표시된다', await 서버.맨위서버이름읽기(), 'mastodon.maxihan.com');
    });
  });

  await test.case(FN_SERVER_007, async ({ params: 값 }) => {
    await test.step('가입 경로 서버 입력칸에 초대 링크 입력', async () => {
      await verify('[서버 고르기] 화면이 노출된다', await 가입경로로(), true, { blocker: true });
      await 서버.서버칸적기(값.초대링크);
      if (!(await 될때까지(driver, async () => 서버.다음켜졌나(), 5_000))) {
        const 맨위 = await 서버.맨위서버이름읽기();
        if (맨위 !== '') await 서버.서버카드누르기(맨위);
      }
    });
    await test.step('가입 경로 [다음] 버튼 선택', async () => {
      await 서버.다음누르기();
      await verify('진행 창이 노출된다', (await 진행창글읽기(driver)) !== '', true);
      await verify('[서버 규칙] 화면으로 이동한다', await new 서버규칙화면(driver).떴나(20_000), true);
    });
  });

  await test.case(FN_SERVER_008, async ({ params: 값 }) => {
    await test.step('서버 입력칸에 초대 링크 다시 입력', async () => {
      await verify('[서버 고르기] 화면이 노출된다', await 가입경로로(), true, { blocker: true });
      await 서버.서버칸적기(값.초대링크);
    });
    await test.step('키보드 완료 키 입력', async () => {
      await 서버.키보드완료누르기();
      await verify('진행 창이 노출된다', (await 진행창글읽기(driver)) !== '', true);
      await verify('[서버 규칙] 화면으로 이동한다', await new 서버규칙화면(driver).떴나(20_000), true);
    });
  });

  await test.case(FN_SERVER_017, async ({ params }) => {
    await test.step('가입이 닫힌 서버 선택 후 [다음] 버튼 선택', async () => {
      await verify('[서버 고르기] 화면이 노출된다', await 가입경로로(), true, { blocker: true });
      await 로그인서버고르고다음(driver, params.서버주소 ?? '');
      await verify('"이 서버는 가입이 막혀 있는 상태입니다." 문구가 노출된다', (await 서버창글들(driver)).includes('이 서버는 가입이 막혀 있는 상태입니다.'), true);
    });
  });

  await test.case(FN_SERVER_018, async ({ params }) => {
    await test.step('초대만 받는 서버 선택 후 [다음] 버튼 선택', async () => {
      await verify('[서버 고르기] 화면이 노출된다', await 가입경로로(), true, { blocker: true });
      await 로그인서버고르고다음(driver, params.서버주소 ?? '');
      await verify('[초대 링크 입력하기] 창이 노출된다', await 서버.초대창떴나(), true);
    });
  });

  await test.case(FN_SERVER_024, async ({ params }) => {
    await test.step('초대 링크 입력칸에 만료된 초대 링크 입력 후 창의 확인 버튼 선택', async () => {
      if (await 서버.초대창떴나(1_000)) await 서버.초대창취소누르기();
      await verify('[서버 고르기] 화면이 노출된다', await 가입경로로(), true, { blocker: true });
      await 서버.초대창열기();
      await 서버.초대링크적기(params.만료링크 ?? '');
      await 서버.초대창다음누르기();
      await verify('입력칸 아래 "이 초대 링크는 만료되었습니다." 문구가 빨간색으로 노출된다', await 서버.초대안내읽기(), '이 초대 링크는 만료되었습니다.');
      await verify('안내 창이 노출되지 않는다', await 서버안내창보이나(driver), false);
    });
  });

  await test.case(FN_SERVER_026, async ({ params }) => {
    await test.step('서버 입력칸에 만료된 초대 링크 입력 후 [다음] 버튼 선택', async () => {
      if (await 서버.초대창떴나(1_000)) await 서버.초대창취소누르기();
      await verify('[서버 고르기] 화면이 노출된다', await 가입경로로(), true, { blocker: true });
      await 서버.서버칸적기(params.만료링크 ?? '');
      if (!(await 될때까지(driver, async () => 서버.다음켜졌나(), 5_000))) {
        const 맨위 = await 서버.맨위서버이름읽기();
        if (맨위 !== '') await 서버.서버카드누르기(맨위);
      }
      await 서버.다음누르기();
      await verify('"만료된 초대 링크" 안내 창이 노출된다', (await 서버창글들(driver)).some((글) => 글.includes('만료된 초대 링크')), true);
    });
  });
});
