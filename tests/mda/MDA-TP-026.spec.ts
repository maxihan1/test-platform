import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 누르기, 목록안글자포함, 사용자명 } from './helpers/app.helper.js';
import { 목록에글자포함보이나 } from './helpers/compose.helper.js';
import { 화면글자보이나 } from './helpers/post-history.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 남의프로필열기, 탭화면으로, 확인창글보이나 } from './helpers/profile.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 팔로우목록화면 } from './pages/follow-list.page.js';
import { 프로필화면 } from './pages/profile.page.js';
import { 글메뉴 } from './pages/status-menu.page.js';

const 컬렉션 = '좋아하는 사진가';

const UI_MEDIA_005 = defineCase({
  tcId: 'MDA-UI-MEDIA-005',
  name: '컬렉션 구간에 [모두 보기] 버튼이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원 컬렉션 "좋아하는 사진가"'],
  held: '보류 — 디바이스 실행 내내 Fail([추천] 탭에 컬렉션 구간이 노출된다) (해 본 것: 20261206095951873-내프로필-추천탭.json · 내 프로필 추천 탭 열어 밀며 컬렉션 구간 보기 1번(010 은 빈 계정 대신 일반 회원))',
  params: z.object({
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
    두번째컬렉션: z.string().min(1).describe('두 번째 사용자가 일반 회원을 넣은 컬렉션 이름').default('QA 두 번째 사용자 컬렉션'),
  }),
  expected: null,
});

const UI_MEDIA_004 = defineCase({
  tcId: 'MDA-UI-MEDIA-004',
  name: '"Collections" 구간이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원 컬렉션 "좋아하는 사진가"'],
  held: '보류 — 디바이스 실행 내내 Fail("좋아하는 사진가" 컬렉션 이름이 표시된다) (해 본 것: 20261206095951873-내프로필-추천탭.json · 내 프로필 추천 탭 열어 밀며 컬렉션 구간 보기 1번(010 은 빈 계정 대신 일반 회원))',
  params: z.object({}),
  expected: null,
});

const UI_MEDIA_006 = defineCase({
  tcId: 'MDA-UI-MEDIA-006',
  name: '"좋아하는 사진가" 제목이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 내 프로필 [추천] 탭'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
    두번째컬렉션: z.string().min(1).describe('두 번째 사용자가 일반 회원을 넣은 컬렉션 이름').default('QA 두 번째 사용자 컬렉션'),
  }),
  expected: null,
});

const UI_MEDIA_007 = defineCase({
  tcId: 'MDA-UI-MEDIA-007',
  name: '"You’re featured in this collection" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자가 일반 회원을 넣은 컬렉션 1건'],
  held: '보류 — 두 번째 사용자가 일반 회원을 넣은 컬렉션을 만드는 API 경로가 가이드 · 앱 조작 맵에 없다 (해 본 것: 20261205105533200-내프로필탭보기.json · 내 프로필 탭 보기 1번)',
  params: z.object({}),
  expected: null,
});

const UI_MEDIA_009 = defineCase({
  tcId: 'MDA-UI-MEDIA-009',
  name: '"공유" 항목이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자가 일반 회원을 넣은 컬렉션 1건; 두 번째 사용자 컬렉션 화면'],
  held: '보류 — 두 번째 사용자가 일반 회원을 넣은 컬렉션을 만드는 API 경로가 가이드 · 앱 조작 맵에 없다 (해 본 것: 20261205105533200-내프로필탭보기.json · 내 프로필 탭 보기 1번)',
  params: z.object({}),
  expected: null,
});

const UI_MEDIA_008 = defineCase({
  tcId: 'MDA-UI-MEDIA-008',
  name: '"Remove yourself from" 으로 시작하는 확인 창이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자가 일반 회원을 넣은 컬렉션 1건; 두 번째 사용자 컬렉션 화면'],
  held: '보류 — 두 번째 사용자가 일반 회원을 넣은 컬렉션을 만드는 API 경로가 가이드 · 앱 조작 맵에 없다 (해 본 것: 20261205105533200-내프로필탭보기.json · 내 프로필 탭 보기 1번)',
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-026',
  name: '컬렉션 — 프로필 추천 탭의 컬렉션을 열어 화면과 메뉴를 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_MEDIA_006, UI_MEDIA_005, UI_MEDIA_004, UI_MEDIA_007, UI_MEDIA_009, UI_MEDIA_008],
});

test(procedure, async ({ driver, params }) => {
  계정꺼내기(params.loginId, params.loginPassword);
  const 두번째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 프로필 = new 프로필화면(driver);
  const 메뉴 = new 글메뉴(driver);
  const 추천탭열기 = async (): Promise<void> => {
    await 탭화면으로(driver);
    await 프로필.내프로필열기();
    await 프로필.탭누르기('추천');
  };
  const 두번째컬렉션열기 = async (): Promise<void> => {
    await 남의프로필열기(driver, 사용자명(두번째.아이디));
    await 프로필.탭누르기('추천');
    await 누르기(driver, 목록안글자포함(params.두번째컬렉션));
  };

  await test.cleanup('치울 것 없음 — 컬렉션을 바꾸지 않는다', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_MEDIA_006, async () => {
    await test.step('내 프로필 [추천] 탭 화면 열기', async () => {
      await 추천탭열기();
      await verify('[추천] 탭이 선택 상태로 표시된다', await 프로필.탭선택됐나('추천'), true, { blocker: true });
    });
    await test.step('"좋아하는 사진가" 컬렉션 선택', async () => {
      await verify('[추천] 탭에 "좋아하는 사진가" 컬렉션이 표시된다', await 목록에글자포함보이나(driver, 컬렉션, 15_000), true, { blocker: true });
      await 누르기(driver, 목록안글자포함(컬렉션));
      await verify('"좋아하는 사진가" 제목이 노출된다', await 화면글자보이나(driver, 컬렉션, 15_000), true);
      await verify('"by @" 표시가 노출된다', await 화면글자보이나(driver, 'by @'), true);
      await verify('계정 목록이 표시된다', await new 팔로우목록화면(driver).떴나(), true);
    });
  });

  await test.case(UI_MEDIA_005, async () => {
    await test.step('내 프로필 [추천] 탭 진입', async () => {
      await 추천탭열기();
      await verify('[추천] 탭이 선택 상태로 표시된다', await 프로필.탭선택됐나('추천'), true, { blocker: true });
      await verify('[추천] 탭에 컬렉션 구간이 노출된다', await 목록에글자포함보이나(driver, 컬렉션, 15_000), true, { blocker: true });
      await verify('컬렉션 구간에 [모두 보기] 버튼이 노출되지 않는다', await 목록에글자포함보이나(driver, '모두 보기', 5_000), false);
    });
  });

  await test.case(UI_MEDIA_004, async () => {
    await test.step('[추천] 탭 [Collections] 구간 진입', async () => {
      await 추천탭열기();
      await verify('[추천] 탭이 선택 상태로 표시된다', await 프로필.탭선택됐나('추천'), true, { blocker: true });
      await verify('"Collections" 구간이 노출된다', await 목록에글자포함보이나(driver, 'Collections', 15_000), true);
      await verify('"좋아하는 사진가" 컬렉션 이름이 표시된다', await 목록에글자포함보이나(driver, 컬렉션), true);
      await verify('컬렉션 이름 아래에 "by @" 표시가 노출된다', await 목록에글자포함보이나(driver, 'by @'), true);
    });
  });

  await test.case(UI_MEDIA_007, async () => {
    await test.step('두 번째 사용자 컬렉션 화면 진입', async () => {
      await 두번째컬렉션열기();
      await verify('두 번째 사용자 컬렉션 화면이 노출된다', await 화면글자보이나(driver, params.두번째컬렉션, 15_000), true, { blocker: true });
      await verify('"You’re featured in this collection" 문구가 노출된다', await 화면글자보이나(driver, 'You’re featured in this collection'), true);
      await verify('[Remove me] 버튼이 노출된다', await 화면글자보이나(driver, 'Remove me'), true);
    });
  });

  await test.case(UI_MEDIA_009, async () => {
    await test.step('컬렉션 화면 [추가 옵션] 메뉴 진입', async () => {
      await 두번째컬렉션열기();
      await verify('두 번째 사용자 컬렉션 화면이 노출된다', await 화면글자보이나(driver, params.두번째컬렉션, 15_000), true, { blocker: true });
      await 누르기(driver, '~옵션 더보기');
      await verify('"공유" 항목이 노출된다', await 메뉴.항목보이나('공유'), true);
      await verify('"브라우저에서 열기" 항목이 노출된다', await 메뉴.항목보이나('브라우저에서 열기'), true);
      await verify('"Report collection" 항목이 노출된다', await 메뉴.항목보이나('Report collection'), true);
      await verify('"Block account" 항목이 노출된다', await 메뉴.항목보이나('Block account'), true);
      await 메뉴.닫기();
    });
  });

  await test.case(UI_MEDIA_008, async () => {
    await test.step('[Remove me] 버튼 선택', async () => {
      await 두번째컬렉션열기();
      await verify('두 번째 사용자 컬렉션 화면이 노출된다', await 화면글자보이나(driver, params.두번째컬렉션, 15_000), true, { blocker: true });
      await 누르기(driver, 목록안글자포함('Remove me'));
      await verify('"Remove yourself from" 으로 시작하는 확인 창이 노출된다', await 확인창글보이나(driver, 'Remove yourself from', 10_000), true);
    });
  });
});
