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

const UI_CARD_007 = defineCase({
  tcId: 'MDA-UI-CARD-007',
  name: '글 카드 시간 뒤에 "에 수정함"이 붙어 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 minjun_dev 의 수정된 글'],
  held: '보류 — 3번 수정해 실행해도 같은 줄로 Fail(글 카드 시간 뒤에 "에 수정함"이 붙어 노출된다) (해 본 것: 20261206031237981-시드-프로필-타임라인.json · 시드 프로필 타임라인 밀며 살펴보기 12번)',
  params: z.object({}),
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

const UI_CARD_009 = defineCase({
  tcId: 'MDA-UI-CARD-009',
  name: '글 카드 본문에 링크가 노출된다',
  platforms: ['android'],
  precondition: [
    '일반 회원 로그인 상태; 시드 news_bot 의 링크 글',
    '일반 회원 로그인 상태; 시드 minjun_dev 의 qa_user1 멘션 글',
    '일반 회원 로그인 상태; 시드 cafe_moon 의 #카페 공개 글',
    '일반 회원 로그인 상태; 시드 jiho_cafe 의 커스텀 에모지 글',
    '일반 회원 로그인 상태; 시드 minjun_dev 의 500자에 가까운 긴 글',
  ],
  held: '보류 — 3번 수정해 실행해도 같은 줄로 Fail(긴 글 카드 본문에 "더보기"가 노출된다) (해 본 것: 20261206031237981-시드-프로필-타임라인.json · 시드 프로필 타임라인 밀며 살펴보기 12번)',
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

const UI_CARD_012 = defineCase({
  tcId: 'MDA-UI-CARD-012',
  name: '"작성자가 미디어를 민감하다고 설정했습니다." 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 hana_photo 의 민감한 미디어 글'],
  held: '보류 — 디바이스 실행 4회 내내 Fail(미디어 자리에 [숨기기] 버튼이 노출된다) (해 본 것: 20261206035951862-프로필-필터버튼-민감-답글.json · 프로필 필터 버튼 · 민감 미디어 표시 누르기 각 1번)',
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

const UI_CARD_002 = defineCase({
  tcId: 'MDA-UI-CARD-002',
  name: '답글 카드 위에 "님에게 답장" 줄이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 jiho_cafe 의 답글'],
  held: '보류 — 디바이스 실행 4회 내내 Fail(답글 카드 위에 "님에게 답장" 줄이 노출된다) (해 본 것: 20261206035951862-프로필-필터버튼-민감-답글.json · 프로필 필터 버튼 · 민감 미디어 표시 누르기 각 1번)',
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
  cases: [UI_CARD_008, UI_CARD_006, UI_CARD_010, UI_CARD_013, UI_CARD_015, UI_CARD_012, UI_CARD_002, UI_CARD_007, UI_CARD_009],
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

  await test.case(UI_CARD_012, async () => {
    await test.step('시드 hana_photo 프로필에서 민감한 미디어 글 카드까지 스크롤', async () => {
      await 사람프로필로(driver, 'hana_photo');
      await verify('[프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await 밀며글자찾기(driver, '무시하고 표시', 'list', 15);
      await 누르기(driver, 목록안글자('무시하고 표시'));
      const 안내 = await 밀며글자찾기(driver, '민감하다고 설정했습니다', 'list', 3);
      await verify('"작성자가 미디어를 민감하다고 설정했습니다." 문구가 노출된다', 안내 === undefined ? '' : await 안내.getText(), '작성자가 미디어를 민감하다고 설정했습니다.');
      await verify('미디어 자리에 [표시] 버튼이 노출된다', await 뜰때까지(driver, 목록안글자('표시'), 5_000), true);
    });
    await test.step('민감한 미디어 글 카드의 [표시] 버튼 선택', async () => {
      await 누르기(driver, 목록안글자('표시'));
      await verify('미디어 자리에 [숨기기] 버튼이 노출된다', await 뜰때까지(driver, 목록안글자('숨기기'), 10_000), true);
    });
  });

  await test.case(UI_CARD_002, async () => {
    await test.step('시드 jiho_cafe 프로필에서 답글 카드까지 스크롤', async () => {
      await 사람프로필로(driver, 'jiho_cafe');
      await verify('[프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      const 줄 = await 밀며글자찾기(driver, '님에게 답장', 'list', 12);
      await verify('답글 카드 위에 "님에게 답장" 줄이 노출된다', 줄 === undefined ? false : await 줄.isDisplayed(), true);
    });
  });

  await test.case(UI_CARD_007, async () => {
    await test.step('시드 minjun_dev 프로필에서 수정된 글 카드까지 스크롤', async () => {
      await 사람프로필로(driver, 'minjun_dev');
      await verify('[프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      const 시간 = await 밀며글자찾기(driver, '수정함', 'list', 12);
      const 글 = 시간 === undefined ? '' : await 시간.getText();
      await verify('글 카드 시간 뒤에 "에 수정함"이 붙어 노출된다', /\S+에 수정함/.test(글), true);
    });
  });

  await test.case(UI_CARD_009, async () => {
    await test.step('시드 news_bot 프로필에서 링크 글 카드까지 스크롤', async () => {
      await 사람프로필로(driver, 'news_bot');
      await verify('[프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await verify('글 카드 본문에 링크가 노출된다', (await 밀며글자찾기(driver, 'https://', 'list', 12)) !== undefined, true);
    });
    await test.step('시드 minjun_dev 프로필에서 멘션 글 카드까지 스크롤', async () => {
      await 사람프로필로(driver, 'minjun_dev');
      await verify('글 카드 본문에 멘션이 노출된다', (await 밀며글자찾기(driver, '@qa_user1', 'list', 12)) !== undefined, true);
    });
    await test.step('시드 cafe_moon 프로필에서 #카페 글 카드까지 스크롤', async () => {
      await 사람프로필로(driver, 'cafe_moon');
      await verify('글 카드 본문에 해시태그가 노출된다', (await 밀며글자찾기(driver, '#카페', 'list', 12)) !== undefined, true);
    });
    await test.step('시드 jiho_cafe 프로필에서 에모지 글 카드까지 스크롤', async () => {
      await 사람프로필로(driver, 'jiho_cafe');
      const 에모지글 = await 밀며글자찾기(driver, ':seed_', 'list', 12);
      const 글 = 에모지글 === undefined ? '' : await 에모지글.getText();
      await verify('글 카드 본문에 사용자 지정 이모지가 노출된다', /:[A-Za-z0-9_]+:/.test(글), true);
    });
    await test.step('시드 minjun_dev 프로필에서 긴 글 카드까지 스크롤', async () => {
      await 사람프로필로(driver, 'minjun_dev');
      const 더보기 = await 밀며글자찾기(driver, '더보기', 'list', 12);
      await verify('긴 글 카드 본문에 "더보기"가 노출된다', 더보기 === undefined ? '' : (await 더보기.getText()).trim(), '더보기');
    });
  });
});
