import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 될때까지, 딥링크열기 } from '@platform/kit/parts';
import { z } from 'zod';

import { 꾸러미, 서버, 사용자명 } from './helpers/app.helper.js';
import { 글주소로상세열기, 글주소만들기 } from './helpers/compose.helper.js';
import { 상세링크카드열기 } from './helpers/media-card.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 사람글찾기 } from './helpers/mastodon-api.helper.js';
import { 선택창항목누르기 } from './helpers/profile.helper.js';
import { 화면글자보이나 } from './helpers/post-history.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 크롬떴나 } from './helpers/system.helper.js';
import { 맞춤탭떴나, 브라우저앱떴나, 홈으로 } from './helpers/timeline.helper.js';
import { 동작화면 } from './pages/behavior.page.js';
import { 홈화면 } from './pages/home.page.js';
import { 프로필화면 } from './pages/profile.page.js';
import { 설정화면 } from './pages/settings.page.js';
import { 글상세화면 } from './pages/status-detail.page.js';

const FN_LINK_006 = defineCase({
  tcId: 'MDA-FN-LINK-006',
  name: '시스템 브라우저에서 https://mastodon.social/@Mastodon 링크 진입 시 mastodon.social 링크로 앱의 프로필 화면이 노출된다',
  platforms: ['android'],
  precondition: [],
  held: '보류 — mastodon.social 컬렉션 주소가 기획서 · 가이드 · 시드에 없어 입력이 필요하다',
  params: z.object({
    컬렉션주소: z.string().describe('https://mastodon.social/@Mastodon/collections/ 아래 컬렉션 하나의 주소 — 비우면 컬렉션 줄은 못 읽음으로 끝난다').optional(),
  }),
  expected: null,
});

const FN_LINK_007 = defineCase({
  tcId: 'MDA-FN-LINK-007',
  name: '시스템 브라우저에서 https://mastodon.maxihan.com/@qa_user1 링크 진입 시 앱 대신 Chrome 브라우저 화면이 표시된다',
  platforms: ['android'],
  precondition: [],
  held: '보류 — 딥링크 열기가 늘 Mastodon 앱을 대상으로 지정해, 앱이 받지 않는 주소는 시스템 브라우저로 열리지 않고 시작 오류가 난다',
  params: z.object({}),
  expected: null,
});

const FN_LINK_008 = defineCase({
  tcId: 'MDA-FN-LINK-008',
  name: '[글 상세] 화면 앱 안 열기 설정에서 본문 링크 선택 시 앱 안 브라우저 화면이 노출된다',
  platforms: ['android'],
  precondition: ['[링크 열기] 설정 앱 안 브라우저 상태', '시드 news_bot 링크 카드 글 상세 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    링크글: z.string().min(1).describe('시드 news_bot 링크 카드 글 본문에 든 링크 주소 일부').default('blog.joinmastodon.org'),
  }),
  expected: null,
});

const FN_LINK_009 = defineCase({
  tcId: 'MDA-FN-LINK-009',
  name: '[글 상세] 화면 시스템 브라우저 설정에서 본문 링크 선택 시 Chrome 브라우저 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['[링크 열기] 설정 시스템 브라우저 상태', '시드 news_bot 링크 카드 글 상세 화면'],
  params: z.object({
    링크글: z.string().min(1).describe('시드 news_bot 링크 카드 글 본문에 든 링크 주소 일부').default('blog.joinmastodon.org'),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-233',
  name: '시스템 브라우저 링크로 앱이 열리는지 보고 링크 열기 설정에 따라 본문 링크가 열리는 곳을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_LINK_008, FN_LINK_009, FN_LINK_007, FN_LINK_006],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 프로필 = new 프로필화면(driver);
  const 상세 = new 글상세화면(driver);
  const 설정 = new 설정화면(driver);
  const 동작 = new 동작화면(driver);

  const 앱으로 = async (): Promise<void> => {
    if ((await driver.getCurrentPackage()) !== 꾸러미) await driver.activateApp(꾸러미);
    await 홈으로(driver);
  };
  const 링크열기맞추기 = async (값: string): Promise<string> => {
    await 앱으로();
    await 설정.홈에서열기();
    await 설정.동작열기다시누르며();
    if ((await 동작.항목값읽기('링크 열기')) !== 값) {
      await 동작.항목누르기('링크 열기');
      await 선택창항목누르기(driver, 값);
      await 될때까지(driver, async () => (await 동작.항목값읽기('링크 열기')) === 값, 15_000);
    }
    const 맞춘값 = await 동작.항목값읽기('링크 열기');
    await 홈으로(driver);
    return 맞춘값;
  };
  const 링크글상세열기 = async (링크글: string): Promise<boolean> => {
    await 글주소로상세열기(driver, 글주소만들기('news_bot', await 사람글찾기(회원, 'news_bot', 링크글)));
    return 상세.떴나();
  };

  await test.cleanup('[링크 열기] 설정을 앱내 브라우저로 되돌리기', async () => {
    await 링크열기맞추기('앱내 브라우저');
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    await verify('일반 회원 로그인 상태', await new 홈화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(FN_LINK_008, async ({ params: 입력 }) => {
    await test.step('[링크 열기] 앱내 브라우저로 맞추고 news_bot 링크 카드 글 상세 진입', async () => {
      await verify('[링크 열기] 설정 앱 안 브라우저 상태', await 링크열기맞추기('앱내 브라우저'), '앱내 브라우저', { blocker: true });
      await verify('시드 news_bot 링크 카드 글 상세 화면', await 링크글상세열기(입력.링크글), true, { blocker: true });
    });
    await test.step('앱 안 열기 설정에서 본문 링크 선택', async () => {
      await 상세링크카드열기(driver);
      await verify('앱 안 브라우저 화면이 노출된다', await 맞춤탭떴나(driver), true);
      await 앱으로();
    });
  });

  await test.case(FN_LINK_009, async ({ params: 입력 }) => {
    await test.step('[링크 열기] 시스템 브라우저로 맞추고 news_bot 링크 카드 글 상세 진입', async () => {
      await verify('[링크 열기] 설정 시스템 브라우저 상태', await 링크열기맞추기('시스템 브라우저'), '시스템 브라우저', { blocker: true });
      await verify('시드 news_bot 링크 카드 글 상세 화면', await 링크글상세열기(입력.링크글), true, { blocker: true });
    });
    await test.step('시스템 브라우저 설정에서 본문 링크 선택', async () => {
      await 상세링크카드열기(driver);
      await verify('Chrome 브라우저 화면으로 이동한다', await 브라우저앱떴나(driver), true);
      await 앱으로();
      await 링크열기맞추기('앱내 브라우저');
    });
  });

  await test.case(FN_LINK_007, async () => {
    await test.step('시스템 브라우저에서 https://mastodon.maxihan.com/@qa_user1 링크 진입', async () => {
      await 앱으로();
      await verify('[홈] 화면에 하단 탭이 표시된다', await 프로필.탭바.보이나('홈', 10_000), true, { blocker: true });
      await 딥링크열기(driver, `https://${서버}/@${사용자명(회원.아이디)}`);
      await verify('앱 대신 Chrome 브라우저 화면이 표시된다', await 크롬떴나(driver), true);
      await 앱으로();
    });
  });

  await test.case(FN_LINK_006, async ({ params: 입력 }) => {
    await test.step('시스템 브라우저에서 https://mastodon.social/@Mastodon 링크 진입', async () => {
      await 앱으로();
      await verify('[홈] 화면에 하단 탭이 표시된다', await 프로필.탭바.보이나('홈', 10_000), true, { blocker: true });
      await 딥링크열기(driver, 'https://mastodon.social/@Mastodon');
      await verify('mastodon.social 링크로 앱의 프로필 화면이 노출된다', await 프로필.떴나(30_000), true);
    });
    await test.step('시스템 브라우저에서 https://mastodon.online/@Gargron 링크 진입', async () => {
      await 앱으로();
      await 딥링크열기(driver, 'https://mastodon.online/@Gargron');
      await verify('mastodon.online 링크로 앱의 프로필 화면이 노출된다', await 프로필.떴나(30_000), true);
    });
    await test.step('시스템 브라우저에서 https://mastodon.social/@Mastodon/collections/ 아래 컬렉션 링크 진입', async () => {
      await 앱으로();
      if (입력.컬렉션주소 === undefined) {
        await verify.unread('앱의 컬렉션 화면이 노출된다', 'mastodon.social 컬렉션 주소 — 가이드 · 시드에 없다');
        return;
      }
      await 딥링크열기(driver, 입력.컬렉션주소);
      await verify('앱의 컬렉션 화면이 노출된다', await 화면글자보이나(driver, 'by @', 30_000), true);
      await 앱으로();
    });
  });
});
