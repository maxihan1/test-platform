import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 밀며보일때까지 } from './helpers/app.helper.js';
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

const UI_HASHTAG_004 = defineCase({
  tcId: 'MDA-UI-HASHTAG-004',
  name: '"해시태그 관리" 제목이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원 #카페 팔로우 상태'],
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

export const procedure = defineProcedure({
  procId: 'MDA-TP-029',
  name: '해시태그 — 해시태그 타임라인과 해시태그 관리 화면을 오가며 팔로우 상태를 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_HASHTAG_002, UI_HASHTAG_006, UI_HASHTAG_003, UI_HASHTAG_004],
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
  const 태그글채우기 = async (태그: string, 개수: number): Promise<void> => {
    for (let 번 = 1; 번 <= 개수; 번 += 1) await 글올리기(회원, `QA MDA-TP-029 #${태그} 메뉴 ${String(번)}`);
  };
  const 헤더넘겨메뉴열기 = async (): Promise<void> => {
    if (!(await 밀며보일때까지(driver, 'list', 해시태그타임라인화면.옵션더보기, 6))) throw new Error('해시태그 타임라인 목록을 내려 헤더를 넘겼지만 [옵션 더보기]가 안 보인다');
    await 태그타임라인.메뉴열기();
  };

  await test.cleanup('#qa태그 · #카페 를 단 QA MDA-TP-029 글 삭제', async () => {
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
      await 태그글채우기('카페', 5);
      await 카페타임라인열기();
      await verify('[해시태그 타임라인] 화면이 노출된다', await 태그타임라인.떴나(), true, { blocker: true });
      await 헤더넘겨메뉴열기();
      await verify('해시태그 메뉴에 "팔로우 해제" 항목이 노출된다', (await 태그타임라인.메뉴항목들읽기()).some((항목) => 항목.includes('팔로우 해제')), true);
      await driver.back();
    });
    await test.step('[#qa태그] 해시태그 타임라인 [추가 옵션] 메뉴 진입', async () => {
      await 홈으로();
      await 태그글채우기('qa태그', 5);
      await 해시태그검색해서열기(driver, 'qa태그');
      await 헤더넘겨메뉴열기();
      await verify('"팔로우" 항목이 노출된다', (await 태그타임라인.메뉴항목들읽기()).some((항목) => 항목.includes('팔로우') && !항목.includes('팔로우 해제')), true);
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
      await verify('"#카페" 줄이 표시된다', (await 관리.태그이름들읽기()).includes('카페'), true);
      await verify('"개 최신 게시물" 문구가 노출된다', (await 관리.줄부제읽기('카페')).includes('개 최신 게시물'), true);
      const 줄수 = await 관리.줄수();
      await verify('줄마다 해제 버튼이 노출된다', 줄수 > 0 && (await 관리.해제버튼수()) === 줄수, true);
    });
  });
});
