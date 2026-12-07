import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 될때까지, 뒤로보냈다오기, 뜰때까지 } from '@platform/kit/parts';
import { z } from 'zod';

import { 꾸러미 } from './helpers/app.helper.js';
import { 웹화면주소읽기 } from './helpers/profile.helper.js';
import { 로그인서버고르고다음, 서버고르기맞추기, 서버안내창보이나, 서버창글들, 앱안브라우저공유버튼보이나, 앱안브라우저떴나, 앱안브라우저본문읽기, 앱안브라우저주소줄읽기, 진행창글읽기, 확인창보이나 } from './helpers/signup.helper.js';
import { 시작화면열기 } from './helpers/start.helper.js';
import { 서버고르기화면 } from './pages/server-pick.page.js';

const FN_SERVER_011 = defineCase({
  tcId: 'MDA-FN-SERVER-011',
  name: '[서버 고르기] 화면 서버 입력칸에 앞뒤 공백을 붙인 "mastodon.maxihan.com" 입력 시 서버 목록 맨 위 카드에 "mastodon.maxihan.com" 이 표시된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 로그인 경로 [돌아오신 것을 환영합니다] 화면'],
  params: z.object({}),
  expected: null,
});

const FN_LOGIN_001 = defineCase({
  tcId: 'MDA-FN-LOGIN-001',
  name: '[서버 고르기] 화면 로그인 경로 [다음] 버튼 선택 시 "인증 준비 중…" 진행 창이 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 로그인 경로 [돌아오신 것을 환영합니다] 화면; 서버 입력칸에 "mastodon.maxihan.com" 입력 상태'],
  held: '보류 — 디바이스 실행 4회 내내 Fail("인증 준비 중…" 진행 창이 노출된다) (해 본 것: 20261206033157750-로그인-거절-딥링크.json · 로그인 브라우저 연 뒤 거절 딥링크로 돌아오기 2번)',
  params: z.object({}),
  expected: null,
});

const FN_SERVER_020 = defineCase({
  tcId: 'MDA-FN-SERVER-020',
  name: '[서버 고르기] 화면 "mastodon.maxihan.com" 서버 카드 선택 후 [다음] 버튼 선택 시 mastodon.maxihan.com 로그인 페이지가 앱 안 브라우저 창에 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 로그인 경로 [돌아오신 것을 환영합니다] 화면'],
  held: '보류 — Galaxy A32 에서만 Fail(mastodon.maxihan.com 로그인 페이지가 앱 안 브라우저 창에 노출된다) — Galaxy S21+ 5G 에서는 Pass (해 본 것: 20261206033157750-로그인-거절-딥링크.json · 로그인 브라우저 열기 2번)',
  params: z.object({}),
  expected: null,
});

const UI_SERVER_011 = defineCase({
  tcId: 'MDA-UI-SERVER-011',
  name: '서버 카드 설명에 "서버 정보 받아오는 중…" 이 표시된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 로그인 경로 [돌아오신 것을 환영합니다] 화면; 서버 입력칸에 "mastodon.maxihan.com" 입력 직후'],
  held: '보류 — 디바이스 실행 내내 Fail("mastodon.maxihan.com" 가 든 목록 줄이 화면에 2개다) (해 본 것: 20261206032039536-로그아웃-서버칸-공유-1.json · 서버 칸에 주소 넣고 [다음] 2번)',
  params: z.object({}),
  expected: null,
});

const FN_SERVER_001 = defineCase({
  tcId: 'MDA-FN-SERVER-001',
  name: '[서버 고르기] 화면 서버 입력칸에 "mastodon.maxihan.com" 입력 후 기기 뒤로 가기 선택 시 입력한 서버 주소를 버릴지 묻는 창이 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 로그인 경로 [돌아오신 것을 환영합니다] 화면'],
  techniques: ['오류 추정'],
  params: z.object({}),
  expected: null,
});

const FN_SERVER_002 = defineCase({
  tcId: 'MDA-FN-SERVER-002',
  name: '[서버 고르기] 화면 서버 입력칸에 "mastodon.maxihan.com" 입력 후 앱을 5초 내렸다 올리기 시 서버 입력칸에 "mastodon.maxihan.com" 이 남아 있다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 로그인 경로 [돌아오신 것을 환영합니다] 화면'],
  techniques: ['오류 추정'],
  params: z.object({}),
  expected: null,
});

const FN_LOGIN_002 = defineCase({
  tcId: 'MDA-FN-LOGIN-002',
  name: '[앱 안 브라우저] 화면 웹 로그인 후 승인 화면 진입 시 승인 화면에 앱 이름 "Mastodon for Android" 가 표시된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 로그인 경로 [돌아오신 것을 환영합니다] 화면; [다음] 선택 후 앱 안 브라우저 창 진입 상태'],
  held: '보류 — 다른 앱 로그인 — Chrome 안에서 웹 로그인과 승인을 끝까지 해야 확인된다',
  params: z.object({}),
  expected: null,
});

const FN_LOGIN_004 = defineCase({
  tcId: 'MDA-FN-LOGIN-004',
  name: '[앱 안 브라우저] 화면 웹에서 이메일 · 비밀번호로 로그인 후 승인 선택 시 "인증을 끝마치는 중…" 진행 창이 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 로그인 경로 [돌아오신 것을 환영합니다] 화면; [다음] 선택 후 앱 안 브라우저 창 진입 상태'],
  held: '보류 — 다른 앱 로그인 — Chrome 안에서 웹 로그인과 승인을 끝까지 해야 확인된다',
  params: z.object({}),
  expected: null,
});

const FN_LOGIN_010 = defineCase({
  tcId: 'MDA-FN-LOGIN-010',
  name: '[앱 안 브라우저] 화면 정지된 계정으로 웹 로그인 시 앱 안 브라우저 창에 웹 [암호 및 보안] 화면이 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 로그인 경로 [돌아오신 것을 환영합니다] 화면; [다음] 선택 후 앱 안 브라우저 창 진입 상태; 정지된 계정'],
  techniques: ['동등 분할'],
  held: '보류 — 다른 앱 로그인 — Chrome 안에서 웹 로그인과 승인을 끝까지 해야 확인된다',
  params: z.object({}),
  expected: null,
});

const FN_LOGIN_003 = defineCase({
  tcId: 'MDA-FN-LOGIN-003',
  name: '[다음] 버튼 선택 후 앱 안 브라우저 창 대기 시 앱 안 브라우저 창 주소에 "mastodon.maxihan.com" 이 표시된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 로그인 경로 [돌아오신 것을 환영합니다] 화면; 서버 입력칸에 "mastodon.maxihan.com" 입력 상태'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-079',
  name: '로그인 경로 — 서버 주소를 넣고 다음으로 앱 안 브라우저까지 넘어간다',
  platforms: ['android'],
  precondition: ['로그아웃 상태'],
  cases: [FN_SERVER_011, FN_LOGIN_003, FN_SERVER_001, FN_SERVER_002, UI_SERVER_011, FN_SERVER_020, FN_LOGIN_001, FN_LOGIN_002, FN_LOGIN_004, FN_LOGIN_010],
});

test(procedure, async ({ driver }) => {
  const 서버 = new 서버고르기화면(driver);

  const 브라우저까지가기 = async (): Promise<boolean> => {
    if (await 앱안브라우저떴나(driver, 2_000)) return true;
    await 서버고르기맞추기(driver, '로그인');
    await 로그인서버고르고다음(driver, 'mastodon.maxihan.com');
    return 앱안브라우저떴나(driver);
  };

  await test.cleanup('치울 것 없음', async () => {});

  await test.step('시작 화면 진입', async () => {
    await 시작화면열기(driver);
  });

  await test.case(FN_SERVER_011, async () => {
    await test.step('서버 입력칸에 앞뒤 공백을 붙인 "mastodon.maxihan.com" 입력', async () => {
      await 서버고르기맞추기(driver, '로그인');
      await verify('[서버 고르기] 화면이 노출된다', await 서버.로그인경로떴나(), true, { blocker: true });
      await 서버.서버칸적기('  mastodon.maxihan.com  ');
      await 될때까지(driver, async () => (await 서버.맨위서버이름읽기(2_000)) === 'mastodon.maxihan.com', 15_000);
      await verify('서버 목록 맨 위 카드에 "mastodon.maxihan.com" 이 표시된다', await 서버.맨위서버이름읽기(), 'mastodon.maxihan.com');
    });
  });

  await test.case(FN_LOGIN_003, async () => {
    await test.step('로그인 경로 [돌아오신 것을 환영합니다] 화면에서 "mastodon.maxihan.com" 입력', async () => {
      if (await 앱안브라우저떴나(driver, 2_000)) await driver.activateApp(꾸러미);
      await 서버고르기맞추기(driver, '로그인');
      await verify('[서버 고르기] 화면이 노출된다', await 서버.로그인경로떴나(), true, { blocker: true });
    });
    await test.step('[다음] 버튼 선택 후 앱 안 브라우저 창 대기', async () => {
      await 로그인서버고르고다음(driver, 'mastodon.maxihan.com');
      await verify('앱 안 브라우저 창 주소에 "mastodon.maxihan.com" 이 표시된다', (await 앱안브라우저주소줄읽기(driver)).includes('mastodon.maxihan.com'), true);
      await verify('앱 안 브라우저 창에 공유 버튼이 노출되지 않는다', await 앱안브라우저공유버튼보이나(driver), false);
    });
  });

  await test.case(FN_SERVER_001, async () => {
    await test.step('서버 입력칸에 "mastodon.maxihan.com" 입력 후 기기 뒤로 가기 선택', async () => {
      await 서버고르기맞추기(driver, '로그인');
      await verify('[서버 고르기] 화면이 노출된다', await 서버.로그인경로떴나(), true, { blocker: true });
      await 서버.서버칸적기('mastodon.maxihan.com');
      if (await driver.isKeyboardShown()) await driver.hideKeyboard();
      await driver.back();
      await verify('입력한 서버 주소를 버릴지 묻는 창이 노출된다', await 확인창보이나(driver, 5_000), true);
    });
  });

  await test.case(FN_SERVER_002, async () => {
    await test.step('서버 입력칸에 "mastodon.maxihan.com" 입력 후 앱을 5초 내렸다 올리기', async () => {
      if (await 서버안내창보이나(driver, 1_000)) await driver.back();
      await 서버고르기맞추기(driver, '로그인');
      await verify('[서버 고르기] 화면이 노출된다', await 서버.로그인경로떴나(), true, { blocker: true });
      await 서버.서버칸적기('mastodon.maxihan.com');
      await 뒤로보냈다오기(driver, 5);
      await 서버.로그인경로떴나();
      await verify('서버 입력칸에 "mastodon.maxihan.com" 이 남아 있다', await 서버.서버칸읽기(), 'mastodon.maxihan.com');
    });
  });

  await test.case(UI_SERVER_011, async () => {
    await test.step('서버 입력칸 비우기', async () => {
      await 서버고르기맞추기(driver, '로그인');
      await verify('[서버 고르기] 화면이 노출된다', await 서버.로그인경로떴나(), true, { blocker: true });
      await 서버.서버칸비우기();
    });
    await test.step('서버 카드 설명 영역 진입', async () => {
      await 서버.서버칸적기('mastodon.maxihan.com');
      await verify('서버 카드 설명에 "서버 정보 받아오는 중…" 이 표시된다', await 서버.서버설명읽기('mastodon.maxihan.com'), '서버 정보 받아오는 중…');
    });
  });

  await test.case(FN_SERVER_020, async () => {
    await test.step('"mastodon.maxihan.com" 서버 카드 선택 후 [다음] 버튼 선택', async () => {
      await 서버고르기맞추기(driver, '로그인');
      await verify('[서버 고르기] 화면이 노출된다', await 서버.로그인경로떴나(), true, { blocker: true });
      await 로그인서버고르고다음(driver, 'mastodon.maxihan.com');
      const 주소 = await 웹화면주소읽기(driver, 'https://mastodon.maxihan.com/auth/sign_in');
      await verify('mastodon.maxihan.com 로그인 페이지가 앱 안 브라우저 창에 노출된다', 주소.startsWith('https://mastodon.maxihan.com/auth/sign_in'), true);
    });
  });

  await test.case(FN_LOGIN_001, async () => {
    await test.step('서버 입력칸에 "mastodon.maxihan.com" 입력 후 서버 카드 선택', async () => {
      await 서버고르기맞추기(driver, '로그인');
      await verify('[서버 고르기] 화면이 노출된다', await 서버.로그인경로떴나(), true, { blocker: true });
      await 서버.서버칸적기('mastodon.maxihan.com');
      await 될때까지(driver, async () => (await 서버.서버이름들()).includes('mastodon.maxihan.com'), 15_000);
      await 서버.서버카드누르기('mastodon.maxihan.com');
      if (!(await 될때까지(driver, async () => 서버.다음켜졌나(), 10_000))) throw new Error('"mastodon.maxihan.com" 카드를 누른 뒤 [다음] 버튼이 켜지지 않는다');
    });
    await test.step('로그인 경로 [다음] 버튼 선택', async () => {
      await 서버.다음누르기();
      await verify('"인증 준비 중…" 진행 창이 노출된다', await 진행창글읽기(driver), '인증 준비 중…');
    });
  });

  await test.case(FN_LOGIN_002, async () => {
    await test.step('웹 로그인 후 승인 화면 진입', async () => {
      await verify('[앱 안 브라우저] 화면이 노출된다', await 브라우저까지가기(), true, { blocker: true });
      const 본문 = await 앱안브라우저본문읽기(driver);
      await verify('승인 화면에 앱 이름 "Mastodon for Android" 가 표시된다', 본문.includes('Mastodon for Android'), true);
      const 범위다있음 = 본문.includes('read') && 본문.includes('write') && 본문.includes('follow') && 본문.includes('push');
      await verify('승인 화면에 권한 범위 read · write · follow · push 가 표시된다', 범위다있음, true);
    });
  });

  await test.case(FN_LOGIN_004, async () => {
    await test.step('웹에서 이메일 · 비밀번호로 로그인 후 승인 선택', async () => {
      await verify('[앱 안 브라우저] 화면이 노출된다', await 브라우저까지가기(), true, { blocker: true });
      await verify('"인증을 끝마치는 중…" 진행 창이 노출된다', (await 서버창글들(driver)).includes('인증을 끝마치는 중…'), true);
      await verify('[홈] 화면이 노출된다', await 뜰때까지(driver, '~홈 타임라인', 30_000), true);
    });
  });

  await test.case(FN_LOGIN_010, async () => {
    await test.step('정지된 계정으로 웹 로그인', async () => {
      await verify('[앱 안 브라우저] 화면이 노출된다', await 브라우저까지가기(), true, { blocker: true });
      await verify('앱 안 브라우저 창에 웹 [암호 및 보안] 화면이 노출된다', (await 앱안브라우저본문읽기(driver)).includes('암호 및 보안'), true);
      await verify('앱 화면으로 돌아오지 않는다', await 앱안브라우저떴나(driver, 2_000), true);
    });
  });
});
