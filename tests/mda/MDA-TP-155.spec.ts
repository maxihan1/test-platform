import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 키보드완료 } from '@platform/kit/parts';
import { z } from 'zod';

import { 검색결과열기, 검색입력열기 } from './helpers/profile.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 검색결과화면 } from './pages/search-results.page.js';
import { 검색입력화면 } from './pages/search.page.js';

const UI_EXPLORE_012 = defineCase({
  tcId: 'MDA-UI-EXPLORE-012',
  name: '검색 결과 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 검색 입력칸에 "카페" 입력 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});
const UI_EXPLORE_013 = defineCase({
  tcId: 'MDA-UI-EXPLORE-013',
  name: '검색 결과 화면이 [사람] 탭 선택 상태로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 검색 입력칸에 "카페" 입력 상태'],
  params: z.object({}),
  expected: null,
});
const FN_EXPLORE_023 = defineCase({
  tcId: 'MDA-FN-EXPLORE-023',
  name: '[검색 결과] 화면 결과 화면 [게시물] 탭 선택 시 "검색어에 대한 결과를 찾을 수 없습니다" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 검색어 "카페" 결과 화면; 시드 cafe_moon 의 #카페 공개 글 1건'],
  params: z.object({}),
  expected: null,
});
const FN_EXPLORE_024 = defineCase({
  tcId: 'MDA-FN-EXPLORE-024',
  name: '[검색 결과] 화면 결과 화면 [사람] 탭 선택 시 [사람] 탭에 hana_photo 계정 줄이 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 검색어 "hana" 결과 화면'],
  params: z.object({}),
  expected: null,
});
const FN_EXPLORE_025 = defineCase({
  tcId: 'MDA-FN-EXPLORE-025',
  name: '[검색 결과] 화면 결과 화면 [해시태그] 탭 선택 시 [해시태그] 탭에 #카페 해시태그 줄이 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 검색어 "카페" 결과 화면'],
  params: z.object({}),
  expected: null,
});
export const procedure = defineProcedure({
  procId: 'MDA-TP-155',
  name: '검색어로 결과 화면을 열어 탭마다 결과를 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_EXPLORE_012, UI_EXPLORE_013, FN_EXPLORE_023, FN_EXPLORE_024, FN_EXPLORE_025],
});

test(procedure, async ({ driver }) => {
  const 검색 = new 검색입력화면(driver);
  const 결과 = new 검색결과화면(driver);
  const 카페입력 = async (): Promise<void> => {
    await 검색입력열기(driver);
    await 검색.검색어넣기('카페');
  };

  await test.cleanup('치울 것 없음(검색 결과를 보기만 한다)', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_EXPLORE_012, async () => {
    await test.step('검색 입력칸에 "카페" 입력', async () => {
      await 카페입력();
      await verify('[검색 입력] 화면이 노출된다', await 검색.떴나(), true, { blocker: true });
    });
    await test.step('키보드 완료 키 입력', async () => {
      await 키보드완료(driver);
      await verify('검색 결과 화면으로 이동한다', await 결과.떴나(), true);
      await verify('[게시물] 탭이 노출된다', await 결과.탭보이나('게시물'), true);
      await verify('[해시태그] 탭이 노출된다', await 결과.탭보이나('해시태그'), true);
      await verify('[사람] 탭이 노출된다', await 결과.탭보이나('사람'), true);
      await verify('[게시물] 탭이 선택된 상태로 표시된다', await 결과.탭선택됐나('게시물'), true);
    });
    await test.step('["카페"가 포함된 게시물들] 줄 선택', async () => {
      await 카페입력();
      await 검색.제안줄누르기('“카페”가 포함된 게시물들');
      await verify('게시물 검색 결과 화면으로 이동한다', await 결과.떴나(), true);
    });
  });

  await test.case(UI_EXPLORE_013, async () => {
    await test.step('검색 입력칸에 "카페" 입력 후 제안 줄 대기', async () => {
      await 카페입력();
      await verify('[검색 입력] 화면이 노출된다', await 검색.떴나(), true, { blocker: true });
    });
    await test.step('["카페"가 포함된 사람들] 줄 선택', async () => {
      await 검색.제안줄누르기('“카페”가 포함된 사람들');
      await verify('검색 결과 화면이 [사람] 탭 선택 상태로 표시된다', await 결과.탭선택됐나('사람'), true);
    });
  });

  await test.case(FN_EXPLORE_023, async () => {
    await test.step('"카페" 검색 후 결과 화면 진입', async () => {
      await 검색결과열기(driver, '카페');
    });
    await test.step('결과 화면 [게시물] 탭 선택', async () => {
      await verify('[검색 결과] 화면이 노출된다', await 결과.떴나(), true, { blocker: true });
      await 결과.탭누르기('게시물');
      await verify('"검색어에 대한 결과를 찾을 수 없습니다" 문구가 노출된다', await 결과.빈안내읽기(), '검색어에 대한 결과를 찾을 수 없습니다');
    });
  });

  await test.case(FN_EXPLORE_024, async () => {
    await test.step('"hana" 검색 후 결과 화면 진입', async () => {
      await 검색결과열기(driver, 'hana');
    });
    await test.step('결과 화면 [사람] 탭 선택', async () => {
      await verify('[검색 결과] 화면이 노출된다', await 결과.떴나(), true, { blocker: true });
      await 결과.탭누르기('사람');
      await verify('[사람] 탭에 hana_photo 계정 줄이 표시된다', (await 결과.사람결과들(15_000)).includes('@hana_photo'), true);
    });
  });

  await test.case(FN_EXPLORE_025, async () => {
    await test.step('"카페" 검색 후 결과 화면 다시 진입', async () => {
      await 검색결과열기(driver, '카페');
    });
    await test.step('결과 화면 [해시태그] 탭 선택', async () => {
      await verify('[검색 결과] 화면이 노출된다', await 결과.떴나(), true, { blocker: true });
      await 결과.탭누르기('해시태그');
      await verify('[해시태그] 탭에 #카페 해시태그 줄이 표시된다', await 결과.결과줄보이나('#카페', 15_000), true);
    });
  });
});
