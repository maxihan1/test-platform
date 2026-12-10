import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 권한창답하기, 될때까지, 뜰때까지, 보이나 } from '@platform/kit/parts';
import { z } from 'zod';

import { 꾸러미, 앱id } from './helpers/app.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 웹승인누르기, 웹승인화면글보이나, 웹승인화면까지로그인 } from './helpers/web-login.helper.js';
import { 웹화면주소읽기 } from './helpers/profile.helper.js';
import { 누르고진행창글읽기, 로그인서버고르고다음, 서버고르기맞추기, 설정에서로그아웃하기, 앱안브라우저떴나 } from './helpers/signup.helper.js';
import { 시작화면열기 } from './helpers/start.helper.js';
import { 서버고르기화면 } from './pages/server-pick.page.js';
import { 시작화면 } from './pages/start.page.js';

const UI_SERVER_012 = defineCase({
  tcId: 'MDA-UI-SERVER-012',
  name: '서버 카드 설명에 "서버 정보 받아오는 중…" 이 표시된다',
  platforms: ['android'],
  precondition: ['로그인 경로 [돌아오신 것을 환영합니다] 화면', '서버 입력칸에 "mastodon.maxihan.com" 입력 직후'],
  held: '보류 — 남은 Fail("mastodon.maxihan.com" 가 든 목록 줄이 화면에 2개다) — 입력칸과 서버 카드 제목이 같은 글자라 둘 다 잡히고, 카드 설명은 "서버 정보 받아오는 중…" 없이 바로 그려진다',
  params: z.object({}),
  expected: null,
});

const FN_LOGIN_015 = defineCase({
  tcId: 'MDA-FN-LOGIN-015',
  name: '[서버 고르기] 화면 로그인 경로 [다음] 버튼 선택 시 "인증 준비 중…" 진행 창이 노출된다',
  platforms: ['android'],
  precondition: ['로그인 경로 [돌아오신 것을 환영합니다] 화면', '서버 입력칸에 "mastodon.maxihan.com" 입력 상태'],
  held: '보류 — 남은 Fail(검증 실패: "인증 준비 중…" 진행 창이 노출된다) — [다음]을 누르면 진행 창을 읽기 전에 Chrome 승인 화면으로 넘어간다',
  params: z.object({}),
  expected: null,
});

const FN_SERVER_031 = defineCase({
  tcId: 'MDA-FN-SERVER-031',
  name: '[서버 고르기] 화면 "mastodon.maxihan.com" 서버 카드 선택 후 [다음] 버튼 선택 시 mastodon.maxihan.com 로그인 페이지가 앱 안 브라우저 창에 노출된다',
  platforms: ['android'],
  precondition: ['로그인 경로 [돌아오신 것을 환영합니다] 화면'],
  held: '보류 — 남은 Fail(검증 실패: mastodon.maxihan.com 로그인 페이지가 앱 안 브라우저 창에 노출된다) — Chrome 에 웹 로그인이 남아 있으면 로그인 페이지 대신 승인 화면이 바로 뜬다',
  params: z.object({}),
  expected: null,
});

const FN_LOGIN_016 = defineCase({
  tcId: 'MDA-FN-LOGIN-016',
  name: '앱 안 브라우저 창 웹 로그인 후 승인 화면 진입 시 승인 화면에 앱 이름 "Mastodon for Android" 가 표시된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(Test timeout of 120000ms exceeded.)',
  precondition: ['로그인 경로 [돌아오신 것을 환영합니다] 화면', '[다음] 선택 후 앱 안 브라우저 창 진입 상태'],
  params: z.object({}),
  expected: null,
});

const FN_LOGIN_017 = defineCase({
  tcId: 'MDA-FN-LOGIN-017',
  name: '앱 안 브라우저 창 웹에서 이메일 · 비밀번호로 로그인 후 승인 선택 시 "인증을 끝마치는 중…" 진행 창이 노출된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(Test timeout of 120000ms exceeded.)',
  precondition: ['로그인 경로 [돌아오신 것을 환영합니다] 화면', '[다음] 선택 후 앱 안 브라우저 창 진입 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-190',
  name: '로그인 경로 — 서버 주소를 넣어 카드 설명을 보고 다음으로 앱 안 브라우저에서 로그인해 승인한다',
  platforms: ['android'],
  precondition: ['로그아웃 상태'],
  cases: [FN_LOGIN_017, UI_SERVER_012, FN_LOGIN_015, FN_SERVER_031, FN_LOGIN_016],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 서버 = new 서버고르기화면(driver);
  const 서버주소 = 'mastodon.maxihan.com';

  const 로그인경로로 = async (): Promise<boolean> => {
    if (await 앱안브라우저떴나(driver, 2_000)) await driver.activateApp(꾸러미);
    await 서버고르기맞추기(driver, '로그인');
    return 서버.로그인경로떴나();
  };

  const 앱로그비우기 = async (): Promise<void> => {
    await driver.getLogs('logcat');
  };
  const 앱로그에있나 = async (조각: string): Promise<boolean> => (await driver.getLogs('logcat')).some((줄) => JSON.stringify(줄).includes(조각));

  await test.cleanup('앱에 로그인돼 홈이 떠 있으면 설정에서 로그아웃해 [승인]으로 생긴 토큰 회수', async () => {
    if (await 앱안브라우저떴나(driver, 1_000)) await driver.activateApp(꾸러미);
    if (await 보이나(driver, 앱id('fab'))) await 설정에서로그아웃하기(driver, 회원.아이디);
  });

  await test.step('시작 화면 진입', async () => {
    await 시작화면열기(driver);
    await verify('로그아웃 상태', await new 시작화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(FN_LOGIN_017, async () => {
    await test.step('웹에서 이메일 · 비밀번호로 로그인 후 승인 선택', async () => {
      await verify('로그인 경로 [돌아오신 것을 환영합니다] 화면', await 로그인경로로(), true, { blocker: true });
      await 로그인서버고르고다음(driver, 서버주소);
      await verify('[다음] 선택 후 앱 안 브라우저 창 진입 상태', await 앱안브라우저떴나(driver), true, { blocker: true });
      await 웹승인화면까지로그인(driver, 회원);
      await verify('앱 안 브라우저 창에 승인 화면이 노출된다', await 웹승인화면글보이나(driver, '승인'), true, { blocker: true });
      await 앱로그비우기();
      const 진행창글 = await 누르고진행창글읽기(driver, () => 웹승인누르기(driver));
      await 권한창답하기(driver, '허용', 15_000);
      const 홈뜸 = await 뜰때까지(driver, 앱id('fab'), 30_000);
      await verify('앱 로그에 mastodon.maxihan.com 토큰 요청이 남는다', await 앱로그에있나(`${서버주소}/oauth/token`), true);
      await verify('[홈] 화면이 노출된다', 홈뜸, true);
      if (진행창글 === '') await verify.unread('"인증을 끝마치는 중…" 진행 창이 노출된다', '[승인]을 누른 직후 진행 창 "인증을 끝마치는 중…" 이 금방 닫혀 글을 못 읽었다');
      await verify('"인증을 끝마치는 중…" 진행 창이 노출된다', 진행창글 === '인증을 끝마치는 중…', true);
    });
  });

  await test.case(UI_SERVER_012, async () => {
    await test.step('서버 카드 설명 영역 진입', async () => {
      await verify('로그인 경로 [돌아오신 것을 환영합니다] 화면', await 로그인경로로(), true, { blocker: true });
      await 앱로그비우기();
      await 서버.서버칸적기(서버주소);
      const 설명 = await 서버.서버설명처음읽기(서버주소);
      await verify('서버 입력칸에 "mastodon.maxihan.com" 입력 직후', await 서버.서버칸읽기(), 서버주소, { blocker: true });
      await 될때까지(driver, async () => (await 서버.서버이름들()).includes(서버주소), 15_000);
      await verify('앱 로그에 mastodon.maxihan.com 서버 정보 요청이 남는다', await 앱로그에있나(`${서버주소}/api/`), true);
      if (!설명.startsWith('서버 정보 받아오는 중')) await verify.unread('서버 카드 설명에 "서버 정보 받아오는 중…" 이 표시된다', `서버 카드 설명이 "${설명}" 으로 바로 그려져 "서버 정보 받아오는 중…" 을 못 읽었다`);
      await verify('서버 카드 설명에 "서버 정보 받아오는 중…" 이 표시된다', 설명 === '서버 정보 받아오는 중…', true);
    });
  });

  await test.case(FN_LOGIN_015, async () => {
    await test.step('로그인 경로 [다음] 버튼 선택', async () => {
      await verify('로그인 경로 [돌아오신 것을 환영합니다] 화면', await 로그인경로로(), true, { blocker: true });
      await 서버.서버칸적기(서버주소);
      await 될때까지(driver, async () => (await 서버.서버이름들()).includes(서버주소), 15_000);
      await verify('서버 입력칸에 "mastodon.maxihan.com" 입력 상태', await 서버.서버칸읽기(), 서버주소, { blocker: true });
      await 서버.서버카드누르기(서버주소);
      await 될때까지(driver, async () => 서버.다음켜졌나(), 10_000);
      await 앱로그비우기();
      const 진행창글 = await 누르고진행창글읽기(driver, () => 서버.다음누르기());
      await 앱안브라우저떴나(driver);
      await verify('앱 로그에 mastodon.maxihan.com 앱 등록 요청이 남는다', await 앱로그에있나(`${서버주소}/api/v1/apps`), true);
      if (진행창글 === '') await verify.unread('"인증 준비 중…" 진행 창이 노출된다', '[다음]을 누른 직후 진행 창 "인증 준비 중…" 이 금방 닫혀 글을 못 읽었다');
      await verify('"인증 준비 중…" 진행 창이 노출된다', 진행창글 === '인증 준비 중…', true);
    });
  });

  await test.case(FN_SERVER_031, async () => {
    await test.step('"mastodon.maxihan.com" 서버 카드 선택 후 [다음] 버튼 선택', async () => {
      await verify('로그인 경로 [돌아오신 것을 환영합니다] 화면', await 로그인경로로(), true, { blocker: true });
      await 로그인서버고르고다음(driver, 서버주소);
      const 주소 = await 웹화면주소읽기(driver, `https://${서버주소}/auth/sign_in`);
      await verify('mastodon.maxihan.com 로그인 페이지가 앱 안 브라우저 창에 노출된다', 주소.startsWith(`https://${서버주소}/auth/sign_in`), true);
      await driver.activateApp(꾸러미);
    });
  });

  await test.case(FN_LOGIN_016, async () => {
    await test.step('웹 로그인 후 승인 화면 진입', async () => {
      await verify('로그인 경로 [돌아오신 것을 환영합니다] 화면', await 로그인경로로(), true, { blocker: true });
      await 로그인서버고르고다음(driver, 서버주소);
      await verify('[다음] 선택 후 앱 안 브라우저 창 진입 상태', await 앱안브라우저떴나(driver), true, { blocker: true });
      await 웹승인화면까지로그인(driver, 회원);
      await verify('승인 화면에 앱 이름 "Mastodon for Android" 가 표시된다', await 웹승인화면글보이나(driver, 'Mastodon for Android'), true);
      const 안보인범위: string[] = [];
      for (const 범위 of ['read', 'write', 'follow', 'push']) if (!(await 웹승인화면글보이나(driver, 범위, 3_000))) 안보인범위.push(범위);
      await verify('승인 화면에 권한 범위 read · write · follow · push 가 표시된다', 안보인범위.join(' · '), '');
    });
  });
});
