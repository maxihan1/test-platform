import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 딥링크열기 } from '@platform/kit/parts';
import { z } from 'zod';

import { 글주소로상세열기, 글주소만들기, 링크카드누르기, 앱안브라우저떴나 } from './helpers/compose.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 사람글찾기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 앞앱떴나 } from './helpers/timeline.helper.js';
import { 꾸러미 } from './helpers/app.helper.js';
import { 앱으로돌아오기, 크롬떴나 } from './helpers/system.helper.js';
import { 글상세화면 } from './pages/status-detail.page.js';
import { 홈화면 } from './pages/home.page.js';
import { 프로필화면 } from './pages/profile.page.js';
import { 동작화면 } from './pages/behavior.page.js';
import { 알림설정화면 } from './pages/notification-settings.page.js';
import { 설정화면 } from './pages/settings.page.js';

const FN_LINK_003 = defineCase({
  tcId: 'MDA-FN-LINK-003',
  name: '[글 상세] 화면 앱 안 열기 설정에서 본문 링크 선택 시 앱 안 브라우저 화면이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [링크 열기] 설정 앱 안 브라우저 상태; 시드 news_bot 링크 카드 글 상세 화면'],
  held: '보류 — Galaxy S21+ 5G 에서만 Fail(앱 안 브라우저 화면이 노출된다) — Galaxy A32 에서는 Pass (해 본 것: 20261206040203423-설정-계정삭제-필터-크롬.json · 링크 눌러 맞춤 탭 열기 1번)',
  params: z.object({
    링크카드제목: z.string().min(1).describe('누를 링크 카드 제목 — 시드 news_bot 링크 카드 글의 카드 제목').default('5.0: A closer look'),
  }),
  expected: null,
});

const FN_LINK_002 = defineCase({
  tcId: 'MDA-FN-LINK-002',
  name: '[링크] 화면 시스템 브라우저에서 https://mastodon.maxihan.com/@qa_user1 링크 진입 시 앱 대신 Chrome 브라우저 화면이 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  held: '보류 — 디바이스 실행 4회 내내 Fail(WebDriverError attempting to start URI. Original error: Starting: Intent { act=android.int) (해 본 것: 20261206040203423-설정-계정삭제-필터-크롬.json · 계정 삭제 · 스포일러 스위치 · 링크 열기 각 1번)',
  params: z.object({
    링크: z.string().min(1).describe('열 링크 — 테스트 서버 사용자 프로필 주소').default('https://mastodon.maxihan.com/@qa_user1'),
  }),
  expected: null,
});

const UI_LINK_001 = defineCase({
  tcId: 'MDA-UI-LINK-001',
  name: '일반 회원 프로필 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 minjun_dev 의 qa_user1 멘션 글 상세 화면'],
  held: '보류 — 본문 속 멘션 링크는 따로 된 화면 요소가 아니라 누를 수 없다 (해 본 것: 20261205105814414-글타래상세.json · 본문 검색 1번)',
  params: z.object({}),
  expected: null,
});

const FN_LINK_001 = defineCase({
  tcId: 'MDA-FN-LINK-001',
  name: '시스템 브라우저에서 https://mastodon.social/@Mastodon 링크 진입 시 mastodon.social 링크로 앱의 프로필 화면이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  held: '보류 — 디바이스 실행 4회 내내 Fail(mastodon.online 링크로 앱의 프로필 화면이 노출된다) (해 본 것: 20261206040203423-설정-계정삭제-필터-크롬.json · 링크 열기 1번)',
  params: null,
  expected: null,
});

const FN_LINK_004 = defineCase({
  tcId: 'MDA-FN-LINK-004',
  name: '[글 상세] 화면 시스템 브라우저 설정에서 본문 링크 선택 시 Chrome 브라우저 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [링크 열기] 설정 시스템 브라우저 상태; 시드 news_bot 링크 카드 글 상세 화면'],
  held: '보류 — 디바이스 실행 내내 Fail([링크 열기] 선택 창에서 "시스템 브라우저" 줄을 15초 안에 못 찾는다) (해 본 것: 20261206040203423-설정-계정삭제-필터-크롬.json · 링크 열기 1번)',
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-030',
  name: '링크 — 본문의 멘션과 링크를 눌러 보고 시스템 브라우저 링크로 앱을 열어 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_LINK_004, FN_LINK_003, FN_LINK_001, FN_LINK_002, UI_LINK_001],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 홈 = new 홈화면(driver);
  const 프로필 = new 프로필화면(driver);
  const 상세 = new 글상세화면(driver);

  const 링크열기맞추기 = async (값: string): Promise<void> => {
    await 홈.뒤로가며첫화면으로();
    const 설정 = new 설정화면(driver);
    const 동작 = new 동작화면(driver);
    await 설정.홈에서열기();
    await 설정.동작열기();
    if ((await 동작.항목값읽기('링크 열기')) !== 값) {
      await 동작.항목누르기('링크 열기');
      await new 알림설정화면(driver).창선택지누르기(값);
    }
    await 홈.뒤로가며첫화면으로();
  };

  await test.cleanup('[링크 열기] 설정을 앱내 브라우저로 되돌린다', async () => {
    await 링크열기맞추기('앱내 브라우저');
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_LINK_004, async () => {
    await test.step('[링크 열기] 설정을 시스템 브라우저로 변경', async () => {
      await 링크열기맞추기('시스템 브라우저');
    });
    await test.step('시드 news_bot 링크 카드 글 상세 화면 열기', async () => {
      await 글주소로상세열기(driver, 글주소만들기('news_bot', await 사람글찾기(회원, 'news_bot', '[새 글] 5.0 미리 보기')));
      await verify('[글 상세] 화면이 노출된다', await 상세.떴나(), true, { blocker: true });
    });
    await test.step('시스템 브라우저 설정에서 본문 링크 선택', async () => {
      await 링크카드누르기(driver, '5.0: A closer look');
      await verify('Chrome 브라우저 화면으로 이동한다', await 크롬떴나(driver), true);
      await 앱으로돌아오기(driver, 글상세화면.답장막대);
    });
  });

  await test.case(FN_LINK_003, async ({ params: 칸 }) => {
    await test.step('시드 news_bot 링크 카드 글 상세 화면 진입', async () => {
      await 글주소로상세열기(driver, 글주소만들기('news_bot', await 사람글찾기(회원, 'news_bot', '[새 글] 5.0 미리 보기')));
    });
    await test.step('앱 안 열기 설정에서 본문 링크 선택', async () => {
      await verify('[글 상세] 화면이 노출된다', await 상세.떴나(), true, { blocker: true });
      await 링크카드누르기(driver, 칸.링크카드제목);
      await verify('앱 안 브라우저 화면이 노출된다', await 앱안브라우저떴나(driver), true);
      await driver.back();
      await 앱으로돌아오기(driver, 글상세화면.답장막대);
    });
  });

  await test.case(FN_LINK_001, async () => {
    await test.step('시스템 브라우저에서 https://mastodon.social/@Mastodon 링크 진입', async () => {
      await 홈.뒤로가며첫화면으로();
      await verify('[홈] 탭 화면이 노출된다', await 홈.떴나(), true, { blocker: true });
      await 딥링크열기(driver, 'https://mastodon.social/@Mastodon');
      await verify('mastodon.social 링크로 앱의 프로필 화면이 노출된다', await 프로필.떴나(20_000), true);
      await 홈.뒤로가며첫화면으로();
    });
    await test.step('시스템 브라우저에서 https://mastodon.online/@Mastodon 링크 진입', async () => {
      await 홈.뒤로가며첫화면으로();
      await 딥링크열기(driver, 'https://mastodon.online/@Mastodon');
      await verify('mastodon.online 링크로 앱의 프로필 화면이 노출된다', await 프로필.떴나(20_000), true);
      await 홈.뒤로가며첫화면으로();
    });
    await test.step('시스템 브라우저에서 https://mastodon.social/@Mastodon/collections/ 아래 컬렉션 링크 진입', async () => {
      await 홈.뒤로가며첫화면으로();
      await 딥링크열기(driver, 'https://mastodon.social/@Mastodon/collections/');
      await verify('앱의 컬렉션 화면이 노출된다', await 앞앱떴나(driver, 꾸러미), true);
      await 홈.뒤로가며첫화면으로();
    });
  });

  await test.case(FN_LINK_002, async ({ params: 칸 }) => {
    await test.step('시스템 브라우저에서 https://mastodon.maxihan.com/@qa_user1 링크 진입', async () => {
      await 홈.뒤로가며첫화면으로();
      await verify('[홈] 탭 화면이 노출된다', await 홈.떴나(), true, { blocker: true });
      await 딥링크열기(driver, 칸.링크);
      await verify('앱 대신 Chrome 브라우저 화면이 표시된다', await 크롬떴나(driver), true);
      await 앱으로돌아오기(driver, 홈화면.새글버튼);
    });
  });

  await test.case(UI_LINK_001, async () => {
    await test.step('본문 "@qa_user1" 멘션 선택', async () => {
      await 홈.뒤로가며첫화면으로();
      await verify('[홈] 탭 화면이 노출된다', await 홈.떴나(), true, { blocker: true });
      await verify('일반 회원 프로필 화면으로 이동한다', '본문 속 멘션은 화면 요소로 안 잡힘', '일반 회원 프로필 화면');
    });
  });
});
