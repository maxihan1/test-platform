import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 둘러보기영역부제들 } from './helpers/noti-profile.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 유행글줄보이나, 유행소식줄보이나, 추천계정줄보이나 } from './helpers/profile.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 탭줄로돌아가기 } from './helpers/timeline.helper.js';
import { 둘러보기화면 } from './pages/explore.page.js';
import { 홈화면 } from './pages/home.page.js';

const UI_EXPLORE_015 = defineCase({
  tcId: 'MDA-UI-EXPLORE-015',
  name: '"당신이 속한 마스토돈 서버에서 관심을 끌고 있는 게시물들입니다." 안내가 노출된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(검증 실패: 서버 유행 게시물 목록이 표시된다)',
  precondition: ['[둘러보기] 화면'],
  params: z.object({}),
  expected: null,
});

const UI_EXPLORE_016 = defineCase({
  tcId: 'MDA-UI-EXPLORE-016',
  name: '유행 해시태그 줄에 숫자가 든 "명이 말하고 있음" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['[둘러보기] 화면'],
  params: z.object({}),
  expected: null,
});

const UI_EXPLORE_017 = defineCase({
  tcId: 'MDA-UI-EXPLORE-017',
  name: '"당신이 속한 마스토돈 서버에서 관심을 끌고 있는 뉴스 스토리들입니다." 안내가 노출된다',
  platforms: ['android'],
  precondition: ['[둘러보기] 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const UI_EXPLORE_018 = defineCase({
  tcId: 'MDA-UI-EXPLORE-018',
  name: '"다른 사용자가 팔로우하는 계정을 기준으로, 이런 계정들도 좋아할 수 있습니다." 안내가 노출된다',
  platforms: ['android'],
  precondition: ['[둘러보기] 화면'],
  params: z.object({}),
  expected: null,
});

const UI_EXPLORE_019 = defineCase({
  tcId: 'MDA-UI-EXPLORE-019',
  name: '[게시물] 탭 목록이 맨 위로 이동한다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(전제 확인 Fail: [게시물] 탭 목록을 아래로 스크롤한 상태)',
  precondition: ['[게시물] 탭 목록을 아래로 스크롤한 상태'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-217',
  name: '둘러보기 탭마다 안내와 목록을 보고 게시물 탭을 다시 눌러 맨 위로 간다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  cases: [UI_EXPLORE_017, UI_EXPLORE_018, UI_EXPLORE_016, UI_EXPLORE_019, UI_EXPLORE_015],
});

test(procedure, async ({ driver, params }) => {
  계정꺼내기(params.loginId, params.loginPassword);
  const 둘러보기 = new 둘러보기화면(driver);
  const 게시물안내 = '당신이 속한 마스토돈 서버에서 관심을 끌고 있는 게시물들입니다.';
  const 소식안내 = '당신이 속한 마스토돈 서버에서 관심을 끌고 있는 뉴스 스토리들입니다.';
  const 추천안내 = '다른 사용자가 팔로우하는 계정을 기준으로, 이런 계정들도 좋아할 수 있습니다.';

  const 둘러보기열기 = async (): Promise<void> => {
    await 탭줄로돌아가기(driver);
    await 둘러보기.열기();
  };

  await test.cleanup('치울 것 없음(둘러보기 탭을 보기만 한다)', async () => {
    await Promise.resolve();
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    await verify('일반 회원 로그인 상태', await new 홈화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(UI_EXPLORE_017, async () => {
    await test.step('[소식] 탭 선택', async () => {
      await 둘러보기열기();
      await verify('[둘러보기] 화면', await 둘러보기.떴나(), true, { blocker: true });
      await 둘러보기.탭누르기('소식');
      await verify('"당신이 속한 마스토돈 서버에서 관심을 끌고 있는 뉴스 스토리들입니다." 안내가 노출된다', (await 둘러보기.안내글들()).includes(소식안내), true);
      await verify('유행 링크 카드 목록이 표시된다', await 유행소식줄보이나(driver), true);
    });
  });

  await test.case(UI_EXPLORE_018, async () => {
    await test.step('[추천] 탭 선택', async () => {
      await 둘러보기열기();
      await verify('[둘러보기] 화면', await 둘러보기.떴나(), true, { blocker: true });
      await 둘러보기.탭누르기('추천');
      await verify('"다른 사용자가 팔로우하는 계정을 기준으로, 이런 계정들도 좋아할 수 있습니다." 안내가 노출된다', (await 둘러보기.안내글들()).includes(추천안내), true);
      await verify('추천 계정 목록이 표시된다', await 추천계정줄보이나(driver), true);
    });
  });

  await test.case(UI_EXPLORE_016, async () => {
    await test.step('[해시태그] 탭 선택', async () => {
      await 둘러보기열기();
      await verify('[둘러보기] 화면', await 둘러보기.떴나(), true, { blocker: true });
      await 둘러보기.탭누르기('해시태그');
      const 부제들 = await 둘러보기영역부제들(driver, 'discover_hashtags');
      await verify('유행 해시태그 줄에 숫자가 든 "명이 말하고 있음" 문구가 노출된다', 부제들.some((글) => /\d+\s*명이 말하고 있음/.test(글)), true);
      await verify('유행 해시태그 줄에 숫자가 든 "오늘 게시한" 문구가 노출된다', 부제들.some((글) => 글.includes('오늘 게시한') && /\d/.test(글)), true);
    });
  });

  await test.case(UI_EXPLORE_019, async () => {
    await test.step('[게시물] 탭 목록 아래로 스크롤', async () => {
      await 둘러보기열기();
      await 둘러보기.탭누르기('게시물');
      await 유행글줄보이나(driver);
      await 둘러보기.게시물목록굴려안내숨기기();
      await verify('[게시물] 탭 목록을 아래로 스크롤한 상태', await 둘러보기.안내글보이나(), false, { blocker: true });
    });
    await test.step('[게시물] 탭 다시 선택', async () => {
      await 둘러보기.탭누르기('게시물');
      await verify('[게시물] 탭 목록이 맨 위로 이동한다', (await 둘러보기.안내글들()).includes(게시물안내), true);
    });
  });

  await test.case(UI_EXPLORE_015, async () => {
    await test.step('[게시물] 탭 선택', async () => {
      await 둘러보기열기();
      await verify('[둘러보기] 화면', await 둘러보기.떴나(), true, { blocker: true });
      await 둘러보기.탭누르기('게시물');
      await verify('"당신이 속한 마스토돈 서버에서 관심을 끌고 있는 게시물들입니다." 안내가 노출된다', (await 둘러보기.안내글들()).includes(게시물안내), true);
      await verify('서버 유행 게시물 목록이 표시된다', await 유행글줄보이나(driver), true);
    });
  });
});
