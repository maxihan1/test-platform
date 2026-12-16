import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 밀며글자찾기, 사람프로필로, 설명까지굴리기, 줄안요소보이나, 줄안글읽기 } from './helpers/timeline.helper.js';
import { 누르기, 목록안글자 } from './helpers/app.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 뜰때까지 } from '@platform/kit/parts';
import { 프로필화면 } from './pages/profile.page.js';

const UI_CARD_008 = defineCase({
  tcId: 'MDA-UI-CARD-008',
  name: '고정 글 카드에 "Pinned" 배지가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 hana_photo 의 고정 글 2건'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const UI_CARD_006 = defineCase({
  tcId: 'MDA-UI-CARD-006',
  name: '글 카드 시간이 날짜로 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 daily_woo 의 8일 넘은 글'],
  params: z.object({}),
  expected: null,
});

const UI_CARD_010 = defineCase({
  tcId: 'MDA-UI-CARD-010',
  name: '글 카드에 내용 경고 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 seoyeon_books 의 내용 경고 글'],
  params: z.object({}),
  expected: null,
});

const UI_CARD_013 = defineCase({
  tcId: 'MDA-UI-CARD-013',
  name: '사진에 "설명이 없는 미디어" 표시가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 hana_photo 의 대체 텍스트 없는 사진 글'],
  params: z.object({}),
  expected: null,
});

const UI_CARD_015 = defineCase({
  tcId: 'MDA-UI-CARD-015',
  name: '링크 카드에 제목이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 news_bot 의 링크 카드 글'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-035',
  name: '시드 프로필을 돌며 고정 · 수정 · 오래된 글과 본문 · 미디어 · 경고 표시를 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_CARD_008, UI_CARD_006, UI_CARD_010, UI_CARD_013, UI_CARD_015],
});

test(procedure, async ({ driver, params }) => {
  계정꺼내기(params.loginId, params.loginPassword);
  const 프로필 = new 프로필화면(driver);

  await test.cleanup('치울 것 없음 — 시드 프로필을 보기만 한다', async () => undefined);

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_CARD_008, async () => {
    await test.step('시드 hana_photo 프로필 진입', async () => {
      await 사람프로필로(driver, 'hana_photo');
      await verify('[프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await verify('고정 글 카드에 "Pinned" 배지가 노출된다', await 프로필.고정배지읽기(), 'Pinned');
    });
  });

  await test.case(UI_CARD_006, async () => {
    await test.step('시드 daily_woo 프로필에서 8일 넘은 글 카드까지 스크롤', async () => {
      await 사람프로필로(driver, 'daily_woo');
      await verify('[프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      const 시간 = await 밀며글자찾기(driver, ' · @daily_woo', 'list', 12);
      const 글 = 시간 === undefined ? '' : await 시간.getText();
      await verify('글 카드 시간이 날짜로 노출된다', /^\d{1,2}월 \d{1,2}일 · /.test(글), true);
    });
  });

  await test.case(UI_CARD_010, async () => {
    await test.step('시드 seoyeon_books 프로필에서 내용 경고 글 카드까지 스크롤', async () => {
      await 사람프로필로(driver, 'seoyeon_books');
      await verify('[프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await 밀며글자찾기(driver, '무시하고 표시', 'list', 15);
      const 경고 = await 줄안글읽기(driver, '무시하고 표시', 'spoiler_title');
      await verify('글 카드에 내용 경고 문구가 노출된다', 경고.trim() !== '', true);
      await verify('글 카드에 [무시하고 표시] 버튼이 노출된다', await 줄안요소보이나(driver, '무시하고 표시', 'spoiler_action'), true);
    });
    await test.step('내용 경고 글 카드의 [무시하고 표시] 버튼 선택', async () => {
      await 누르기(driver, 목록안글자('무시하고 표시'));
      await verify('글 카드에 [다시 숨기기] 버튼이 노출된다', await 뜰때까지(driver, 목록안글자('다시 숨기기'), 10_000), true);
    });
  });

  await test.case(UI_CARD_013, async () => {
    await test.step('시드 hana_photo 프로필에서 대체 텍스트 없는 사진 글 카드까지 스크롤', async () => {
      await 사람프로필로(driver, 'hana_photo');
      await verify('[프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await verify('사진에 "설명이 없는 미디어" 표시가 노출된다', (await 설명까지굴리기(driver, '설명이 없는 미디어')) !== undefined, true);
    });
  });

  await test.case(UI_CARD_015, async () => {
    await test.step('시드 news_bot 링크 카드 글의 링크 카드 영역까지 스크롤', async () => {
      await 사람프로필로(driver, 'news_bot');
      await verify('[프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await 밀며글자찾기(driver, '에 의해', 'list', 12);
      await verify('링크 카드에 제목이 노출된다', (await 줄안글읽기(driver, '에 의해', 'title')).trim() !== '', true);
      await verify('링크 카드에 설명이 노출된다', (await 줄안글읽기(driver, '에 의해', 'description')).trim() !== '', true);
      await verify('링크 카드에 이미지가 노출된다', await 줄안요소보이나(driver, '에 의해', 'photo'), true);
      await verify('링크 카드에 "에 의해" 문구가 노출된다', await 줄안글읽기(driver, '에 의해', 'author_after'), '에 의해');
    });
  });
});
