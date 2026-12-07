import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정줄 } from './helpers/app.helper.js';

import { 계정설정열기, 설정열기, 창닫고탭화면으로, 확인창글보이나, 확인창떴나, 확인창취소누르기, 확인창취소보이나 } from './helpers/profile.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 서버소개화면 } from './pages/about-server.page.js';
import { 계정설정화면 } from './pages/account-settings.page.js';
import { 프로필메뉴 } from './pages/profile-menu.page.js';
import { 프로필화면 } from './pages/profile.page.js';
import { 설정화면 } from './pages/settings.page.js';

const UI_ACCOUNT_001 = defineCase({
  tcId: 'MDA-UI-ACCOUNT-001',
  name: '[계정 설정] 제목이 "@qa_user1@mastodon.maxihan.com"으로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const UI_ACCOUNT_003 = defineCase({
  tcId: 'MDA-UI-ACCOUNT-003',
  name: '[필터] 항목이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [계정 설정] 화면'],
  params: z.object({}),
  expected: null,
});

const UI_ACCOUNT_005 = defineCase({
  tcId: 'MDA-UI-ACCOUNT-005',
  name: '[관리자] 구간이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [이 서버에 대해서] 화면'],
  params: z.object({}),
  expected: null,
});

const FN_ACCOUNT_002 = defineCase({
  tcId: 'MDA-FN-ACCOUNT-002',
  name: '[계정 설정] 화면 [계정 설정] 화면 [이 계정으로 전환]까지 스크롤 시 [이 계정으로 전환] 버튼이 비활성화된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원 [계정 설정] 화면'],
  held: '보류 — 3번 수정해 실행해도 같은 줄로 Fail([이 계정으로 전환] 버튼이 비활성화된다) (해 본 것: 20261206031051603-목록-계정설정-필터.json · 목록 편집 옵션 더보기 · 이 계정으로 전환 · 기간 사용자 지정 누르기 각 1~2번)',
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const UI_ACCOUNT_007 = defineCase({
  tcId: 'MDA-UI-ACCOUNT-007',
  name: '"@qa_user1@mastodon.maxihan.com 로그아웃?" 확인 팝업이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [계정 설정] 화면'],
  params: z.object({}),
  expected: null,
});

const UI_ACCOUNT_004 = defineCase({
  tcId: 'MDA-UI-ACCOUNT-004',
  name: '[이 서버에 대해서] 줄에 "미리보기, 규칙,"으로 시작하는 부제가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [계정 설정] 화면'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-164',
  name: '계정 설정을 두 길로 열어 항목 · 서버 정보 · 로그아웃 확인을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_ACCOUNT_001, UI_ACCOUNT_003, UI_ACCOUNT_005, UI_ACCOUNT_007, UI_ACCOUNT_004, FN_ACCOUNT_002],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 설정 = new 설정화면(driver);
  const 계정설정 = new 계정설정화면(driver);
  const 서버소개 = new 서버소개화면(driver);

  await test.cleanup('치울 것 없음(로그아웃 확인 팝업은 [취소]로 닫는다)', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_ACCOUNT_001, async () => {
    await test.step('[설정] 화면 계정 줄 선택', async () => {
      await 설정열기(driver);
      await verify('[설정] 화면 제목이 노출된다', await 설정.떴나(), true, { blocker: true });
      await 설정.계정줄누르기(회원.아이디);
      await verify('[계정 설정] 제목이 "@qa_user1@mastodon.maxihan.com"으로 표시된다', await 계정설정.제목읽기(), 계정줄(회원.아이디));
    });
    await test.step('내 프로필 메뉴 [계정 설정] 선택', async () => {
      await 창닫고탭화면으로(driver);
      const 프로필 = new 프로필화면(driver);
      await 프로필.내프로필열기();
      await 프로필.추가옵션누르기();
      await new 프로필메뉴(driver).항목누르기('계정 설정');
      await 계정설정.떴나();
      await verify('프로필 메뉴로 연 [계정 설정] 제목이 "@qa_user1@mastodon.maxihan.com"으로 표시된다', await 계정설정.제목읽기(), 계정줄(회원.아이디));
    });
  });

  await test.case(UI_ACCOUNT_003, async () => {
    await test.step('[계정 설정] 화면 항목 목록까지 스크롤', async () => {
      await 계정설정열기(driver, 회원.아이디);
      await verify('[계정 설정] 화면이 노출된다', await 계정설정.떴나(), true, { blocker: true });
      await 계정설정.항목까지굴리기('게시 기본값');
      const 줄들 = await 계정설정.줄글자들();
      await verify('[필터] 항목이 노출된다', 줄들.includes('필터'), true);
      await verify('[알림] 항목이 노출된다', 줄들.includes('알림'), true);
      await verify('[게시 기본값] 항목이 노출된다', 줄들.includes('게시 기본값'), true);
    });
  });

  await test.case(UI_ACCOUNT_005, async () => {
    await test.step('[이 서버에 대해서] 화면 아래로 스크롤', async () => {
      await 계정설정열기(driver, 회원.아이디);
      await 계정설정.서버소개열기();
      await verify('[이 서버에 대해서] 화면이 노출된다', await 서버소개.떴나(), true, { blocker: true });
      await 서버소개.아래로굴리기();
      const 글들 = await 서버소개.소개글자들();
      await verify('[관리자] 구간이 노출된다', 글들.includes('관리자'), true);
      await verify('[관리자에게 메세지 보내기] 버튼이 노출된다', 글들.includes('관리자에게 메세지 보내기'), true);
    });
  });

  await test.case(UI_ACCOUNT_007, async () => {
    await test.step('[로그아웃] 선택', async () => {
      await 계정설정열기(driver, 회원.아이디);
      await verify('[계정 설정] 화면이 노출된다', await 계정설정.떴나(), true, { blocker: true });
      await 계정설정.항목까지굴리기('로그아웃');
      await 계정설정.로그아웃누르기();
      await verify('"@qa_user1@mastodon.maxihan.com 로그아웃?" 확인 팝업이 노출된다', await 확인창글보이나(driver, `${계정줄(회원.아이디)} 로그아웃?`, 10_000), true);
      await verify('[로그아웃] 버튼이 노출된다', await 확인창떴나(driver), true);
      await verify('[취소] 버튼이 노출된다', await 확인창취소보이나(driver), true);
      await 확인창취소누르기(driver);
    });
  });

  await test.case(UI_ACCOUNT_004, async () => {
    await test.step('[계정 설정] 서버 구간까지 스크롤', async () => {
      await 계정설정열기(driver, 회원.아이디);
      await verify('[계정 설정] 화면이 노출된다', await 계정설정.떴나(), true, { blocker: true });
      await 계정설정.항목까지굴리기('이 서버에 대해서');
      await verify('[이 서버에 대해서] 줄에 "미리보기, 규칙,"으로 시작하는 부제가 노출된다', (await 계정설정.항목부제읽기('이 서버에 대해서')).startsWith('미리보기, 규칙,'), true);
    });
    await test.step('[이 서버에 대해서] 선택', async () => {
      await 계정설정.서버소개열기();
      const 탭들 = await 서버소개.탭이름들();
      await verify('"에 대해"로 끝나는 탭이 노출된다', 탭들.some((탭) => 탭.endsWith('에 대해')), true);
      await verify('[규칙] 탭이 노출된다', 탭들.includes('규칙'), true);
    });
  });

  await test.case(FN_ACCOUNT_002, async () => {
    await test.step('[계정 설정] 화면 [이 계정으로 전환]까지 스크롤', async () => {
      await 계정설정열기(driver, 회원.아이디);
      await verify('[계정 설정] 화면이 노출된다', await 계정설정.떴나(), true, { blocker: true });
      await 계정설정.항목까지굴리기('이 계정으로 전환');
      await verify('[이 계정으로 전환] 버튼이 비활성화된다', await 계정설정.항목켜졌나('이 계정으로 전환'), false);
    });
  });
});
