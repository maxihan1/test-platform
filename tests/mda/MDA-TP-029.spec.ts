import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 해시태그검색해서열기 } from './helpers/compose.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글올리기, 내글비우기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 해시태그관리화면 } from './pages/hashtag-manage.page.js';
import { 해시태그타임라인화면 } from './pages/hashtag-timeline.page.js';
import { 홈화면 } from './pages/home.page.js';
import { 프로필메뉴 } from './pages/profile-menu.page.js';
import { 프로필화면 } from './pages/profile.page.js';

const UI_HASHTAG_002 = defineCase({
  tcId: 'MDA-UI-HASHTAG-002',
  name: '"#카페" 제목이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원 #카페 팔로우 상태', '일반 회원 로그인 상태; 일반 회원이 팔로우하지 않은 #qa태그'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const FN_HASHTAG_001 = defineCase({
  tcId: 'MDA-FN-HASHTAG-001',
  name: '[홈] 화면 홈 탭 진입 시 홈 타임라인에 시드 cafe_moon 의 #카페 글이 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원 #카페 팔로우 상태; 시드 cafe_moon #카페 공개 글 1건'],
  held: '보류 — 홈 목록에 테스트 계정의 QA 글이 쌓여 시드 cafe_moon 의 #카페 글까지 내려가지 못한다 — 계정 비우기 도우미가 없다 (해 본 것: 20261206035814139-홈-굴리기-카페글.json · 홈 12번 밀고 시드 글 살펴보기 1번)',
  params: z.object({}),
  expected: null,
});

const UI_HASHTAG_004 = defineCase({
  tcId: 'MDA-UI-HASHTAG-004',
  name: '"해시태그 관리" 제목이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원 #카페 팔로우 상태'],
  params: z.object({}),
  expected: null,
});

const UI_HASHTAG_005 = defineCase({
  tcId: 'MDA-UI-HASHTAG-005',
  name: '"#카페 님을 언팔로우 할까요?" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원 #카페 팔로우 상태; [해시태그 관리] 화면'],
  held: '보류 — 3번 Fail("카페" 줄 해제 버튼을 눌렀지만 확인 창이 안 떴다) — [해시태그 관리] 줄의 해제 버튼을 누르면 확인 창 대신 "#카페 팔로우 해제" 메뉴가 먼저 뜬다 (해 본 것: 20261207192729086-해시태그관리-해제버튼-1.json · 20261207192800436-해시태그관리-해제버튼-2.json · 20261207192820082-해시태그관리-해제버튼-3.json · 홈 드롭다운으로 [해시태그 관리]를 열어 첫 줄 해제 버튼 누르기 3번)',
  params: z.object({}),
  expected: null,
});

const UI_HASHTAG_006 = defineCase({
  tcId: 'MDA-UI-HASHTAG-006',
  name: '[#오늘의사진] 해시태그 타임라인으로 이동한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [해시태그 관리] 화면'],
  params: z.object({}),
  expected: null,
});

const UI_HASHTAG_003 = defineCase({
  tcId: 'MDA-UI-HASHTAG-003',
  name: '해시태그 메뉴에 "팔로우 해제" 항목이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원 #카페 팔로우 상태; [#카페] 해시태그 타임라인', '일반 회원 로그인 상태; [#qa태그] 해시태그 타임라인'],
  params: z.object({}),
  expected: null,
});

const UI_HASHTAG_001 = defineCase({
  tcId: 'MDA-UI-HASHTAG-001',
  name: '글 상세에서 [#카페] 해시태그 타임라인으로 이동한다',
  platforms: ['android'],
  precondition: [
    '일반 회원 로그인 상태; 일반 회원 #카페 팔로우 상태; 시드 cafe_moon #카페 글 상세 화면',
    '일반 회원 로그인 상태; 둘러보기 탭 화면',
    '일반 회원 로그인 상태; 검색 결과 화면',
    '일반 회원 로그인 상태; 일반 회원 #카페 팔로우 상태; 홈 탭 화면',
    '일반 회원 로그인 상태; 일반 회원 #카페 팔로우 상태; [해시태그 관리] 화면',
  ],
  held: '보류 — 본문 속 해시태그 링크는 따로 된 화면 요소가 아니라 누를 수 없다 (해 본 것: 20261205105814414-글타래상세.json · 본문 검색 1번)',
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-029',
  name: '해시태그 — 해시태그 타임라인과 해시태그 관리 화면을 오가며 팔로우 상태를 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_HASHTAG_002, UI_HASHTAG_006, UI_HASHTAG_003, UI_HASHTAG_004, FN_HASHTAG_001, UI_HASHTAG_001, UI_HASHTAG_005],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 홈 = new 홈화면(driver);
  const 태그타임라인 = new 해시태그타임라인화면(driver);
  const 관리 = new 해시태그관리화면(driver);

  const 홈으로 = async (): Promise<void> => {
    await 홈.뒤로가며첫화면으로();
  };
  const 카페타임라인열기 = async (): Promise<void> => {
    await 홈으로();
    await 홈.드롭다운열기();
    await 홈.드롭다운항목누르기('팔로우 중인 해시태그');
    await 홈.드롭다운항목누르기('#카페');
  };
  const 관리화면열기 = async (): Promise<void> => {
    await 홈으로();
    await 홈.드롭다운열기();
    await 홈.드롭다운항목누르기('팔로우 중인 해시태그');
    await 홈.드롭다운항목누르기('해시태그 관리');
  };

  await test.cleanup('#qa태그 를 단 글 삭제', async () => {
    await 내글비우기(회원, 'QA MDA-TP-029');
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_HASHTAG_002, async () => {
    await test.step('[#카페] 해시태그 타임라인 진입', async () => {
      await 카페타임라인열기();
      await verify('[해시태그 타임라인] 화면이 노출된다', await 태그타임라인.떴나(), true, { blocker: true });
      await verify('"#카페" 제목이 노출된다', await 태그타임라인.제목읽기(), '#카페');
      const 요약 = await 태그타임라인.요약읽기();
      await verify('"게시물" 개수 요약이 표시된다', 요약.includes('게시물'), true);
      await verify('"명의 참여자" 요약이 표시된다', 요약.includes('명의 참여자'), true);
      await verify('"오늘 게시한" 요약이 표시된다', 요약.includes('오늘 게시한'), true);
      await verify('[팔로잉] 버튼이 노출된다', await 태그타임라인.팔로우버튼읽기(), '팔로잉');
    });
    await test.step('팔로우하지 않은 [#qa태그] 해시태그 타임라인 진입', async () => {
      await 글올리기(회원, 'QA MDA-TP-029 #qa태그');
      await 해시태그검색해서열기(driver, 'qa태그');
      await verify('[팔로우] 버튼이 노출된다', await 태그타임라인.팔로우버튼읽기(), '팔로우');
    });
  });

  await test.case(UI_HASHTAG_006, async () => {
    await test.step('"#오늘의사진" 줄 선택', async () => {
      if (!(await 관리.떴나(5_000))) await 관리화면열기();
      await verify('[해시태그 관리] 화면이 노출된다', await 관리.떴나(), true, { blocker: true });
      await 관리.줄누르기('오늘의사진');
      await verify('[#오늘의사진] 해시태그 타임라인으로 이동한다', await 태그타임라인.제목읽기(), '#오늘의사진');
    });
  });

  await test.case(UI_HASHTAG_003, async () => {
    await test.step('[#카페] 해시태그 타임라인 [추가 옵션] 메뉴 진입', async () => {
      await 카페타임라인열기();
      await verify('[해시태그 타임라인] 화면이 노출된다', await 태그타임라인.떴나(), true, { blocker: true });
      await 태그타임라인.메뉴열기();
      await verify('해시태그 메뉴에 "팔로우 해제" 항목이 노출된다', (await 태그타임라인.메뉴항목들읽기()).includes('팔로우 해제'), true);
      await driver.back();
    });
    await test.step('[#qa태그] 해시태그 타임라인 [추가 옵션] 메뉴 진입', async () => {
      await 홈으로();
      await 글올리기(회원, 'QA MDA-TP-029 #qa태그 메뉴');
      await 해시태그검색해서열기(driver, 'qa태그');
      await 태그타임라인.메뉴열기();
      await verify('"팔로우" 항목이 노출된다', (await 태그타임라인.메뉴항목들읽기()).includes('팔로우'), true);
      await driver.back();
    });
  });

  await test.case(UI_HASHTAG_004, async () => {
    await test.step('홈 드롭다운의 [팔로우 중인 해시태그] 선택', async () => {
      await 관리화면열기();
      await verify('[해시태그 관리] 화면이 노출된다', await 관리.떴나(), true, { blocker: true });
      await verify('"해시태그 관리" 제목이 노출된다', await 관리.제목읽기(), '해시태그 관리');
    });
    await test.step('내 프로필 [추가 옵션] 메뉴의 [팔로우 중인 해시태그] 선택', async () => {
      await 홈으로();
      const 프로필 = new 프로필화면(driver);
      await 프로필.내프로필열기();
      await 프로필.추가옵션누르기();
      await new 프로필메뉴(driver).항목누르기('팔로우 중인 해시태그');
      await verify('프로필 메뉴로 연 화면에 "해시태그 관리" 제목이 노출된다', await 관리.제목읽기(), '해시태그 관리');
      await verify('"#카페" 줄이 표시된다', (await 관리.태그이름들읽기()).includes('#카페'), true);
      await verify('"개 최신 게시물" 문구가 노출된다', (await 관리.줄부제읽기('#카페')).includes('개 최신 게시물'), true);
      const 줄수 = await 관리.줄수();
      await verify('줄마다 해제 버튼이 노출된다', 줄수 > 0 && (await 관리.해제버튼수()) === 줄수, true);
    });
  });

  await test.case(FN_HASHTAG_001, async () => {
    await test.step('홈 탭 진입', async () => {
      await 홈으로();
      await verify('[홈] 탭 화면이 노출된다', await 홈.떴나(), true, { blocker: true });
      await 홈.당겨서새로고침();
      await verify('홈 타임라인에 시드 cafe_moon 의 #카페 글이 표시된다', await 홈.글뜰때까지('@cafe_moon', 20), true);
    });
  });

  await test.case(UI_HASHTAG_001, async () => {
    await test.step('시드 cafe_moon 글 본문 #카페 선택', async () => {
      await 홈으로();
      await verify('[홈] 탭 화면이 노출된다', await 홈.떴나(), true, { blocker: true });
      await verify('글 상세에서 [#카페] 해시태그 타임라인으로 이동한다', '본문 속 해시태그는 화면 요소로 안 잡힘', '#카페');
    });
    await test.step('둘러보기 유행 해시태그 선택', async () => {
      await verify('선택한 해시태그의 해시태그 타임라인으로 이동한다', '유행 해시태그 줄 주소를 아직 못 읽음', '해시태그 타임라인');
    });
    await test.step('검색 결과의 #카페 해시태그 선택', async () => {
      await 해시태그검색해서열기(driver, '카페');
      await verify('검색 결과에서 [#카페] 해시태그 타임라인으로 이동한다', await 태그타임라인.제목읽기(), '#카페');
    });
    await test.step('홈 드롭다운의 #카페 선택', async () => {
      await 카페타임라인열기();
      await verify('홈 드롭다운에서 [#카페] 해시태그 타임라인으로 이동한다', await 태그타임라인.제목읽기(), '#카페');
    });
    await test.step('[해시태그 관리] 화면 #카페 줄 선택', async () => {
      await 관리화면열기();
      await 관리.줄누르기('#카페');
      await verify('[해시태그 관리]에서 [#카페] 해시태그 타임라인으로 이동한다', await 태그타임라인.제목읽기(), '#카페');
    });
  });

  await test.case(UI_HASHTAG_005, async () => {
    await test.step('"#카페" 줄 해제 버튼 선택', async () => {
      if (!(await 관리.떴나(5_000))) await 관리화면열기();
      await verify('[해시태그 관리] 화면이 노출된다', await 관리.떴나(), true, { blocker: true });
      await 관리.해제누르기('카페');
      const 창글 = [await 관리.창제목읽기(), await 관리.창문구읽기()];
      await verify('"#카페 님을 언팔로우 할까요?" 문구가 노출된다', 창글.includes('#카페 님을 언팔로우 할까요?'), true);
      const 버튼들 = await 관리.창버튼들읽기();
      await verify('[팔로우 해제] 버튼이 노출된다', 버튼들.includes('팔로우 해제'), true);
      await verify('[취소] 버튼이 노출된다', 버튼들.includes('취소'), true);
      if (버튼들.includes('취소')) await 관리.창버튼누르기('취소');
    });
  });
});
