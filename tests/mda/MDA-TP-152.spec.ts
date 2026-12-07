import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import {
  둘러보기빈안내보이나,
  유행글줄보이나,
  유행소식줄보이나,
  유행해시태그줄글보이나,
  추천계정줄보이나,
  탭화면으로,
} from './helpers/profile.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 둘러보기화면 } from './pages/explore.page.js';

const UI_EXPLORE_002 = defineCase({
  tcId: 'MDA-UI-EXPLORE-002',
  name: '[게시물] 탭이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});
const UI_EXPLORE_003 = defineCase({
  tcId: 'MDA-UI-EXPLORE-003',
  name: '"당신이 속한 마스토돈 서버에서 관심을 끌고 있는 게시물들입니다." 안내가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [둘러보기] 화면'],
  held: '보류 — 어드민 키 없음 — 서버 유행 게시물은 관리자가 승인해야 생기는데 대상 서버의 유행 게시물이 비어 있다(/api/v1/trends/statuses 빈 목록)',
  params: z.object({}),
  expected: null,
});
const UI_EXPLORE_004 = defineCase({
  tcId: 'MDA-UI-EXPLORE-004',
  name: '유행 해시태그 줄에 숫자가 든 "명이 말하고 있음" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [둘러보기] 화면'],
  held: '보류 — 어드민 키 없음 — 서버 유행 해시태그는 관리자가 승인해야 생기는데 대상 서버의 유행 해시태그가 비어 있다(/api/v1/trends/tags 빈 목록)',
  params: z.object({}),
  expected: null,
});
const UI_EXPLORE_005 = defineCase({
  tcId: 'MDA-UI-EXPLORE-005',
  name: '"당신이 속한 마스토돈 서버에서 관심을 끌고 있는 뉴스 스토리들입니다." 안내가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [둘러보기] 화면'],
  held: '보류 — 어드민 키 없음 — 서버 유행 링크는 관리자가 승인해야 생기는데 대상 서버의 유행 링크가 비어 있다(/api/v1/trends/links 빈 목록)',
  params: z.object({}),
  expected: null,
});
const UI_EXPLORE_006 = defineCase({
  tcId: 'MDA-UI-EXPLORE-006',
  name: '"다른 사용자가 팔로우하는 계정을 기준으로, 이런 계정들도 좋아할 수 있습니다." 안내가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [둘러보기] 화면'],
  held: '보류 — 어드민 키 없음 — 추천 계정은 관리자가 정해야 생기는데 대상 서버의 추천 계정이 비어 있다',
  params: z.object({}),
  expected: null,
});
const UI_EXPLORE_007 = defineCase({
  tcId: 'MDA-UI-EXPLORE-007',
  name: '[게시물] 탭 목록이 맨 위로 이동한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [게시물] 탭 목록을 아래로 스크롤한 상태'],
  held: '보류 — 어드민 키 없음 — 유행 게시물 목록이 비어 목록을 내리고 맨 위로 가는 동작을 만들 수 없다(/api/v1/trends/statuses 빈 목록)',
  params: z.object({}),
  expected: null,
});
const UI_EXPLORE_008 = defineCase({
  tcId: 'MDA-UI-EXPLORE-008',
  name: '[게시물] 탭에 빈 화면 안내가 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 서버 유행 글 0건; 서버 유행 해시태그 0건; 서버 유행 소식 0건'],
  held: '보류 — 유행 글 · 해시태그 · 소식이 빈 서버 상태를 만들 길 없음. 대상 서버에는 유행 글이 있다 (해 본 것: 20261205104317478-둘러보기유행.json · 둘러보기 열기 1번)',
  params: z.object({}),
  expected: null,
});
export const procedure = defineProcedure({
  procId: 'MDA-TP-152',
  name: '둘러보기 탭을 하나씩 눌러 안내 문구와 목록을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_EXPLORE_002, UI_EXPLORE_005, UI_EXPLORE_006, UI_EXPLORE_003, UI_EXPLORE_004, UI_EXPLORE_007, UI_EXPLORE_008],
});

test(procedure, async ({ driver }) => {
  const 둘러보기 = new 둘러보기화면(driver);
  const 둘러보기열기 = async (): Promise<void> => {
    await 탭화면으로(driver);
    await 둘러보기.열기();
  };

  await test.cleanup('치울 것 없음(둘러보기 탭을 보기만 한다)', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_EXPLORE_002, async () => {
    await test.step('[둘러보기] 탭 진입', async () => {
      await 둘러보기열기();
      await verify('[둘러보기] 화면이 노출된다', await 둘러보기.떴나(), true, { blocker: true });
      await verify('[게시물] 탭이 노출된다', await 둘러보기.탭보이나('게시물'), true);
      await verify('[해시태그] 탭이 노출된다', await 둘러보기.탭보이나('해시태그'), true);
      await verify('[소식] 탭이 노출된다', await 둘러보기.탭보이나('소식'), true);
      await verify('[추천] 탭이 노출된다', await 둘러보기.탭보이나('추천'), true);
    });
  });

  await test.case(UI_EXPLORE_005, async () => {
    await test.step('[소식] 탭 선택', async () => {
      await 둘러보기열기();
      await verify('[둘러보기] 화면이 노출된다', await 둘러보기.떴나(), true, { blocker: true });
      await 둘러보기.탭누르기('소식');
      await verify(
        '"당신이 속한 마스토돈 서버에서 관심을 끌고 있는 뉴스 스토리들입니다." 안내가 노출된다',
        (await 둘러보기.안내글들()).includes('당신이 속한 마스토돈 서버에서 관심을 끌고 있는 뉴스 스토리들입니다.'),
        true,
      );
      if (!(await 유행소식줄보이나(driver))) await verify.unread('유행 링크 카드 목록이 표시된다', '[소식] 탭에 링크 카드 줄이 하나도 안 나옴');
      await verify('유행 링크 카드 목록이 표시된다', await 유행소식줄보이나(driver, 0), true);
    });
  });

  await test.case(UI_EXPLORE_006, async () => {
    await test.step('[추천] 탭 선택', async () => {
      await 둘러보기열기();
      await verify('[둘러보기] 화면이 노출된다', await 둘러보기.떴나(), true, { blocker: true });
      await 둘러보기.탭누르기('추천');
      await verify(
        '"다른 사용자가 팔로우하는 계정을 기준으로, 이런 계정들도 좋아할 수 있습니다." 안내가 노출된다',
        (await 둘러보기.안내글들()).includes('다른 사용자가 팔로우하는 계정을 기준으로, 이런 계정들도 좋아할 수 있습니다.'),
        true,
      );
      await verify('추천 계정 목록이 표시된다', await 추천계정줄보이나(driver, 0), true);
    });
  });

  await test.case(UI_EXPLORE_003, async () => {
    await test.step('[게시물] 탭 선택', async () => {
      await 둘러보기열기();
      await verify('[둘러보기] 화면이 노출된다', await 둘러보기.떴나(), true, { blocker: true });
      await 둘러보기.탭누르기('게시물');
      await verify(
        '"당신이 속한 마스토돈 서버에서 관심을 끌고 있는 게시물들입니다." 안내가 노출된다',
        (await 둘러보기.안내글들()).includes('당신이 속한 마스토돈 서버에서 관심을 끌고 있는 게시물들입니다.'),
        true,
      );
      if (!(await 유행글줄보이나(driver))) await verify.unread('서버 유행 게시물 목록이 표시된다', '[게시물] 탭에 글 줄이 하나도 안 나옴');
      await verify('서버 유행 게시물 목록이 표시된다', await 유행글줄보이나(driver, 0), true);
    });
  });

  await test.case(UI_EXPLORE_004, async () => {
    await test.step('[해시태그] 탭 선택', async () => {
      await 둘러보기열기();
      await verify('[둘러보기] 화면이 노출된다', await 둘러보기.떴나(), true, { blocker: true });
      await 둘러보기.탭누르기('해시태그');
      if (!(await 유행해시태그줄글보이나(driver, '명이 말하고 있음'))) {
        await verify.unread('유행 해시태그 줄에 숫자가 든 "명이 말하고 있음" 문구가 노출된다', '[해시태그] 탭에 유행 해시태그 줄이 하나도 안 나옴');
      }
      await verify('유행 해시태그 줄에 숫자가 든 "명이 말하고 있음" 문구가 노출된다', await 유행해시태그줄글보이나(driver, '명이 말하고 있음', 0), true);
      await verify('유행 해시태그 줄에 숫자가 든 "오늘 게시한" 문구가 노출된다', await 유행해시태그줄글보이나(driver, '오늘 게시한', 5_000), true);
    });
  });

  await test.case(UI_EXPLORE_007, async () => {
    await test.step('[게시물] 탭 목록 아래로 스크롤', async () => {
      await 둘러보기열기();
      await 둘러보기.탭누르기('게시물');
      await verify('[둘러보기] 화면이 노출된다', await 둘러보기.떴나(), true, { blocker: true });
      await 둘러보기.목록아래로굴리기();
      await verify('[게시물] 탭 맨 위 안내 문구가 화면 밖으로 밀려난다', (await 둘러보기.안내글들()).includes('당신이 속한 마스토돈 서버에서 관심을 끌고 있는 게시물들입니다.'), false, { blocker: true });
    });
    await test.step('[게시물] 탭 다시 선택', async () => {
      await 둘러보기.탭누르기('게시물');
      await verify('[게시물] 탭 목록이 맨 위로 이동한다', (await 둘러보기.안내글들()).includes('당신이 속한 마스토돈 서버에서 관심을 끌고 있는 게시물들입니다.'), true);
    });
  });

  await test.case(UI_EXPLORE_008, async () => {
    await test.step('유행 응답이 빈 서버에서 [게시물] 탭 선택', async () => {
      await 둘러보기열기();
      await verify('[둘러보기] 화면이 노출된다', await 둘러보기.떴나(), true, { blocker: true });
      await 둘러보기.탭누르기('게시물');
      await verify('[게시물] 탭에 빈 화면 안내가 표시된다', await 둘러보기빈안내보이나(driver, 'discover_posts'), true);
    });
    await test.step('유행 응답이 빈 서버에서 [해시태그] 탭 선택', async () => {
      await 둘러보기.탭누르기('해시태그');
      await verify('[해시태그] 탭에 빈 화면 안내가 표시된다', await 둘러보기빈안내보이나(driver, 'discover_hashtags'), true);
    });
    await test.step('유행 응답이 빈 서버에서 [소식] 탭 선택', async () => {
      await 둘러보기.탭누르기('소식');
      await verify('[소식] 탭에 빈 화면 안내가 표시된다', await 둘러보기빈안내보이나(driver, 'discover_news'), true);
    });
  });
});
