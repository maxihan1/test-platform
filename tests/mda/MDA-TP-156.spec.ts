import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 뒤로보냈다오기, 보이나, 사라질때까지 } from '@platform/kit/parts';
import { z } from 'zod';

import { 검색결과열기, 검색입력열기, 사진글주소, 토스트있나 } from './helpers/profile.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 도구줄글자보이나 } from './helpers/list-filter.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 둘러보기화면 } from './pages/explore.page.js';
import { 프로필화면 } from './pages/profile.page.js';
import { 검색입력화면 } from './pages/search.page.js';
import { 글상세화면 } from './pages/status-detail.page.js';

const FN_EXPLORE_006 = defineCase({
  tcId: 'MDA-FN-EXPLORE-006',
  name: '[검색 입력] 화면 검색 입력 화면 재진입 시 최근 검색에 "카페"가 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 검색어 "카페" 검색 완료 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});
const FN_EXPLORE_027 = defineCase({
  tcId: 'MDA-FN-EXPLORE-027',
  name: '[검색 입력] 화면 hana_photo 사진 3장 글 주소 입력 후 [마스토돈에서 URL 열기] 선택 시 사진 3장 글의 스레드 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 hana_photo 사진 3장 글 주소'],
  params: z.object({}),
  expected: null,
});
const FN_EXPLORE_028 = defineCase({
  tcId: 'MDA-FN-EXPLORE-028',
  name: '[검색 입력] 화면 hana_photo 프로필 주소 입력 후 [마스토돈에서 URL 열기] 선택 시 hana_photo 프로필로 이동한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 hana_photo 프로필 주소'],
  params: z.object({}),
  expected: null,
});
const FN_EXPLORE_029 = defineCase({
  tcId: 'MDA-FN-EXPLORE-029',
  name: '[검색 입력] 화면 컬렉션 "좋아하는 사진가" 주소 입력 후 [마스토돈에서 URL 열기] 선택 시 "좋아하는 사진가" 컬렉션 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 컬렉션 "좋아하는 사진가" 주소'],
  held: '보류 — 시드 컬렉션 "좋아하는 사진가" 주소를 얻을 API 경로가 가이드 · 앱 조작 맵에 없다 (해 본 것: 20261205104317478-둘러보기유행.json · 둘러보기 열기 1번)',
  params: z.object({
    컬렉션주소: z.string().describe('시드 컬렉션 "좋아하는 사진가" 주소'),
  }),
  expected: null,
});
const FN_EXPLORE_030 = defineCase({
  tcId: 'MDA-FN-EXPLORE-030',
  name: '[검색 입력] 화면 "https://mastodon.maxihan.com/qa-none-path" 입력 후 [마스토돈에서 URL 열기] 선택 시 "이 링크는 앱에서 지원하지 않습니다." 토스트가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 검색 입력 화면'],
  held: '보류 — 3번 수정해 실행해도 같은 줄로 Fail("이 링크는 앱에서 지원하지 않습니다." 토스트가 노출된다) — 디바이스 살펴보기에서는 그 토스트가 떴지만 케이스의 토스트 읽기가 한 번도 못 읽었다 (해 본 것: 20261206031148447-검색-주소-토스트.json · 검색 제안 줄 누르기 각 2번)',
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});
const FN_EXPLORE_031 = defineCase({
  tcId: 'MDA-FN-EXPLORE-031',
  name: '[검색 입력] 화면 "@qa_none_9999" 입력 후 [@qa_none_9999@mastodon.maxihan.com로 이동] 선택 시 "검색어에 대한 결과를 찾을 수 없습니다" 토스트가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 검색 입력 화면; 서버에 없는 계정 이름 qa_none_9999'],
  held: '보류 — 3번 수정해 실행해도 같은 줄로 Fail("검색어에 대한 결과를 찾을 수 없습니다" 토스트가 노출된다) — 디바이스 살펴보기에서는 그 토스트가 떴지만 케이스의 토스트 읽기가 한 번도 못 읽었다 (해 본 것: 20261206031148447-검색-주소-토스트.json · 검색 제안 줄 누르기 각 2번)',
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});
const FN_EXPLORE_026 = defineCase({
  tcId: 'MDA-FN-EXPLORE-026',
  name: '[검색 입력] 화면 검색 입력칸에 "카페" 입력 후 앱을 5초 내렸다 올리기 시 검색 입력칸에 "카페"가 남아 있다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 검색 입력 화면'],
  params: z.object({}),
  expected: null,
});
const FN_EXPLORE_005 = defineCase({
  tcId: 'MDA-FN-EXPLORE-005',
  name: '[검색 입력] 화면 검색 입력칸에 "오늘" 입력 후 뒤로 가기 시 [둘러보기] 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 검색 입력 화면'],
  techniques: ['오류 추정'],
  params: z.object({}),
  expected: null,
});
const UI_EXPLORE_014 = defineCase({
  tcId: 'MDA-UI-EXPLORE-014',
  name: '"링크 열기…" 진행 창이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 검색 입력칸에 hana_photo 프로필 주소 입력 상태'],
  held: '보류 — 잠깐 떴다 사라지는 진행 창이라 화면을 찍기 전에 사라진다 (해 본 것: 20261205111412517-게시보호막.json · 게시 뒤 진행 창 찍기 1번)',
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-156',
  name: '검색 입력 화면에서 URL · @이름 줄을 눌러 이동하고 입력 중 앱을 내렸다 올리거나 뒤로 간다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_EXPLORE_006, FN_EXPLORE_027, FN_EXPLORE_028, FN_EXPLORE_026, FN_EXPLORE_005, FN_EXPLORE_030, FN_EXPLORE_031, FN_EXPLORE_029, UI_EXPLORE_014],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 검색 = new 검색입력화면(driver);
  const 프로필 = new 프로필화면(driver);
  const 둘러보기 = new 둘러보기화면(driver);

  await test.cleanup('치울 것 없음(검색 입력 화면에서 이동만 한다)', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_EXPLORE_006, async () => {
    await test.step('"카페" 검색 완료', async () => {
      await 검색결과열기(driver, '카페');
    });
    await test.step('검색 입력 화면 재진입', async () => {
      await 검색입력열기(driver);
      await verify('[검색 입력] 화면이 노출된다', await 검색.떴나(), true, { blocker: true });
      await verify('최근 검색에 "카페"가 표시된다', await 검색.제안줄보이나('카페'), true);
    });
  });

  await test.case(FN_EXPLORE_027, async () => {
    await test.step('hana_photo 사진 3장 글 주소 입력 후 [마스토돈에서 URL 열기] 선택', async () => {
      const 주소 = await 사진글주소(회원, 'hana_photo', 3);
      await 검색입력열기(driver);
      await verify('[검색 입력] 화면이 노출된다', await 검색.떴나(), true, { blocker: true });
      await 검색.검색어넣기(주소);
      await 검색.제안줄누르기('마스토돈에서 URL 열기');
      await verify('사진 3장 글의 스레드 화면으로 이동한다', await new 글상세화면(driver).떴나(20_000), true);
    });
  });

  await test.case(FN_EXPLORE_028, async () => {
    await test.step('hana_photo 프로필 주소 입력 후 [마스토돈에서 URL 열기] 선택', async () => {
      await 검색입력열기(driver);
      await verify('[검색 입력] 화면이 노출된다', await 검색.떴나(), true, { blocker: true });
      await 검색.검색어넣기('https://mastodon.maxihan.com/@hana_photo');
      await 검색.제안줄누르기('마스토돈에서 URL 열기');
      await 프로필.떴나(20_000);
      await verify('hana_photo 프로필로 이동한다', (await 프로필.계정이름읽기()).startsWith('@hana_photo'), true);
    });
  });

  await test.case(FN_EXPLORE_026, async () => {
    await test.step('검색 입력칸에 "카페" 입력 후 앱을 5초 내렸다 올리기', async () => {
      await 검색입력열기(driver);
      await verify('[검색 입력] 화면이 노출된다', await 검색.떴나(), true, { blocker: true });
      await 검색.검색어넣기('카페');
      await 뒤로보냈다오기(driver, 5);
      await 검색.떴나();
      await verify('검색 입력칸에 "카페"가 남아 있다', await 검색.입력칸글읽기(), '카페');
    });
  });

  await test.case(FN_EXPLORE_005, async () => {
    await test.step('검색 입력칸에 "오늘" 입력 후 뒤로 가기', async () => {
      await 검색입력열기(driver);
      await verify('[검색 입력] 화면이 노출된다', await 검색.떴나(), true, { blocker: true });
      await 검색.검색어넣기('오늘');
      await driver.back();
      if (!(await 사라질때까지(driver, 검색입력화면.입력칸, 3_000))) await driver.back();
      await verify('[둘러보기] 화면으로 이동한다', await 둘러보기.떴나(), true);
      await verify('입력한 "오늘"이 말없이 사라지지 않는다', (await 둘러보기.검색창글읽기()).includes('오늘'), true);
    });
  });

  await test.case(FN_EXPLORE_030, async () => {
    await test.step('"https://mastodon.maxihan.com/qa-none-path" 입력 후 [마스토돈에서 URL 열기] 선택', async () => {
      await 검색입력열기(driver);
      await verify('[검색 입력] 화면이 노출된다', await 검색.떴나(), true, { blocker: true });
      await 검색.검색어넣기('https://mastodon.maxihan.com/qa-none-path');
      await 검색.제안줄누르기('마스토돈에서 URL 열기');
      await verify('"이 링크는 앱에서 지원하지 않습니다." 토스트가 노출된다', await 토스트있나(driver, '이 링크는 앱에서 지원하지 않습니다.', 15_000), true);
    });
  });

  await test.case(FN_EXPLORE_031, async () => {
    await test.step('"@qa_none_9999" 입력 후 [@qa_none_9999@mastodon.maxihan.com로 이동] 선택', async () => {
      await 검색입력열기(driver);
      await verify('[검색 입력] 화면이 노출된다', await 검색.떴나(), true, { blocker: true });
      await 검색.검색어넣기('@qa_none_9999');
      await 검색.제안줄누르기('@qa_none_9999@mastodon.maxihan.com로 이동');
      await verify('"검색어에 대한 결과를 찾을 수 없습니다" 토스트가 노출된다', await 토스트있나(driver, '검색어에 대한 결과를 찾을 수 없습니다', 15_000), true);
    });
  });

  await test.case(FN_EXPLORE_029, async ({ params: 칸 }) => {
    await test.step('컬렉션 "좋아하는 사진가" 주소 입력 후 [마스토돈에서 URL 열기] 선택', async () => {
      await 검색입력열기(driver);
      await verify('[검색 입력] 화면이 노출된다', await 검색.떴나(), true, { blocker: true });
      await 검색.검색어넣기(칸.컬렉션주소);
      await 검색.제안줄누르기('마스토돈에서 URL 열기');
      await verify('"좋아하는 사진가" 컬렉션 화면으로 이동한다', await 도구줄글자보이나(driver, '좋아하는 사진가', 20_000), true);
    });
  });

  await test.case(UI_EXPLORE_014, async () => {
    await test.step('[마스토돈에서 URL 열기] 줄 선택', async () => {
      await verify('앱 화면이 노출된다', await 보이나(driver, 'id=android:id/content'), true, { blocker: true });
      await verify('"링크 열기…" 진행 창이 노출된다', false, true);
    });
  });
});
