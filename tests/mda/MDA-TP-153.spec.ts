import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 검색입력열기, 최근모두지우기보이나 } from './helpers/profile.helper.js';
import { 사람프로필로 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 검색입력화면 } from './pages/search.page.js';

const UI_EXPLORE_009 = defineCase({
  tcId: 'MDA-UI-EXPLORE-009',
  name: '검색 입력칸에 "Mastodon에서 찾아보기" 힌트가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [둘러보기] 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});
const UI_EXPLORE_010 = defineCase({
  tcId: 'MDA-UI-EXPLORE-010',
  name: '"최근앱" 제목이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 최근 검색 1건 이상'],
  params: z.object({}),
  expected: null,
});
const FN_EXPLORE_008 = defineCase({
  tcId: 'MDA-FN-EXPLORE-008',
  name: '[검색 입력] 화면 검색 입력칸에 "https://mastodon.maxihan.com/@hana_photo" 입력 시 [마스토돈에서 URL 열기] 줄이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 검색 입력 화면'],
  techniques: ['결정 테이블'],
  params: z.object({}),
  expected: null,
});
const FN_EXPLORE_009 = defineCase({
  tcId: 'MDA-FN-EXPLORE-009',
  name: '[검색 입력] 화면 검색 입력칸에 "https://mastodon.maxihan.com/@hana photo" 입력 시 [마스토돈에서 URL 열기] 줄이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 검색 입력 화면'],
  techniques: ['결정 테이블'],
  params: z.object({}),
  expected: null,
});
const FN_EXPLORE_010 = defineCase({
  tcId: 'MDA-FN-EXPLORE-010',
  name: '[검색 입력] 화면 검색 입력칸에 "http://mastodon.maxihan.com/@hana_photo" 입력 시 [마스토돈에서 URL 열기] 줄이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 검색 입력 화면'],
  techniques: ['결정 테이블'],
  params: z.object({}),
  expected: null,
});
const FN_EXPLORE_011 = defineCase({
  tcId: 'MDA-FN-EXPLORE-011',
  name: '[검색 입력] 화면 검색 입력칸에 "#카페" 입력 시 [#카페가 포함된 게시물들] 줄이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 검색 입력 화면'],
  params: z.object({}),
  expected: null,
});
const FN_EXPLORE_012 = defineCase({
  tcId: 'MDA-FN-EXPLORE-012',
  name: '[검색 입력] 화면 검색 입력칸에 "카페" 입력 시 해시태그 줄은 노출되지 않고 ["카페"가 포함된 게시물들] 줄이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 검색 입력 화면'],
  params: z.object({}),
  expected: null,
});
const FN_EXPLORE_013 = defineCase({
  tcId: 'MDA-FN-EXPLORE-013',
  name: '[검색 입력] 화면 검색 입력칸에 "@hana_photo" 입력 시 [@hana_photo@mastodon.maxihan.com로 이동] 줄이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 검색 입력 화면'],
  params: z.object({}),
  expected: null,
});
const FN_EXPLORE_014 = defineCase({
  tcId: 'MDA-FN-EXPLORE-014',
  name: '[검색 입력] 화면 검색 입력칸에 "hana_photo@mastodon.maxihan.com" 입력 시 [@hana_photo로 이동] 줄이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 검색 입력 화면'],
  params: z.object({}),
  expected: null,
});
const FN_EXPLORE_015 = defineCase({
  tcId: 'MDA-FN-EXPLORE-015',
  name: '[검색 입력] 화면 검색 입력칸에 "오늘" 입력 시 ["오늘"가 포함된 게시물들] 줄이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 검색 입력 화면'],
  params: z.object({}),
  expected: null,
});
export const procedure = defineProcedure({
  procId: 'MDA-TP-153',
  name: '검색 입력 화면에서 검색어 형태마다 붙는 줄을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_EXPLORE_009, UI_EXPLORE_010, FN_EXPLORE_008, FN_EXPLORE_009, FN_EXPLORE_010, FN_EXPLORE_011, FN_EXPLORE_012, FN_EXPLORE_013, FN_EXPLORE_014, FN_EXPLORE_015],
});

test(procedure, async ({ driver }) => {
  const 검색 = new 검색입력화면(driver);
  const 검색어로제안보기 = async (검색어: string): Promise<boolean> => {
    await 검색.검색어넣기(검색어);
    return 검색.제안줄보이나(`${검색어}”가 포함된 게시물들`, 15_000);
  };

  await test.cleanup('치울 것 없음(검색 입력 화면의 제안 줄을 보기만 한다)', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_EXPLORE_009, async () => {
    await test.step('검색 입력 화면 진입', async () => {
      await 검색입력열기(driver);
      await verify('[검색 입력] 화면이 노출된다', await 검색.떴나(), true, { blocker: true });
      await verify('검색 입력칸에 "Mastodon에서 찾아보기" 힌트가 노출된다', await 검색.입력칸글읽기(), 'Mastodon에서 찾아보기');
    });
  });

  await test.case(UI_EXPLORE_010, async () => {
    await test.step('검색 결과에서 시드 hana_photo 계정을 연 뒤 검색 입력 화면 재진입', async () => {
      await 사람프로필로(driver, 'hana_photo');
      await 검색입력열기(driver);
    });
    await test.step('검색 입력칸 비움', async () => {
      await verify('[검색 입력] 화면이 노출된다', await 검색.떴나(), true, { blocker: true });
      await 검색.검색어비우기();
      await verify('"최근앱" 제목이 노출된다', await 검색.제안줄보이나('최근앱'), true);
      await verify('[모두 지우기] 버튼이 노출된다', await 최근모두지우기보이나(driver), true);
    });
  });

  await test.case(FN_EXPLORE_008, async () => {
    await test.step('검색 입력칸에 "https://mastodon.maxihan.com/@hana_photo" 입력', async () => {
      await 검색입력열기(driver);
      await verify('[검색 입력] 화면이 노출된다', await 검색.떴나(), true, { blocker: true });
      await 검색어로제안보기('https://mastodon.maxihan.com/@hana_photo');
      await verify('[마스토돈에서 URL 열기] 줄이 노출된다', await 검색.제안줄보이나('마스토돈에서 URL 열기'), true);
    });
  });

  await test.case(FN_EXPLORE_009, async () => {
    await test.step('검색 입력칸에 "https://mastodon.maxihan.com/@hana photo" 입력', async () => {
      await 검색입력열기(driver);
      await verify('[검색 입력] 화면이 노출된다', await 검색.떴나(), true, { blocker: true });
      await verify('검색어 제안 줄이 표시된다', await 검색어로제안보기('https://mastodon.maxihan.com/@hana photo'), true, { blocker: true });
      await verify('[마스토돈에서 URL 열기] 줄이 노출되지 않는다', await 검색.제안줄보이나('마스토돈에서 URL 열기', 0), false);
    });
  });

  await test.case(FN_EXPLORE_010, async () => {
    await test.step('검색 입력칸에 "http://mastodon.maxihan.com/@hana_photo" 입력', async () => {
      await 검색입력열기(driver);
      await verify('[검색 입력] 화면이 노출된다', await 검색.떴나(), true, { blocker: true });
      await verify('검색어 제안 줄이 표시된다', await 검색어로제안보기('http://mastodon.maxihan.com/@hana_photo'), true, { blocker: true });
      await verify('[마스토돈에서 URL 열기] 줄이 노출되지 않는다', await 검색.제안줄보이나('마스토돈에서 URL 열기', 0), false);
    });
  });

  await test.case(FN_EXPLORE_011, async () => {
    await test.step('검색 입력칸에 "#카페" 입력', async () => {
      await 검색입력열기(driver);
      await verify('[검색 입력] 화면이 노출된다', await 검색.떴나(), true, { blocker: true });
      await 검색.검색어넣기('#카페');
      await verify('[#카페가 포함된 게시물들] 줄이 노출된다', await 검색.제안줄보이나('#카페가 포함된 게시물들', 15_000), true);
    });
  });

  await test.case(FN_EXPLORE_012, async () => {
    await test.step('검색 입력칸에 "카페" 입력', async () => {
      await 검색입력열기(driver);
      await verify('[검색 입력] 화면이 노출된다', await 검색.떴나(), true, { blocker: true });
      await 검색.검색어넣기('카페');
      await verify(
        '해시태그 줄은 노출되지 않고 ["카페"가 포함된 게시물들] 줄이 노출된다',
        (await 검색.제안줄보이나('“카페”가 포함된 게시물들', 15_000)) && !(await 검색.제안줄보이나('#카페가 포함된 게시물들', 0)),
        true,
      );
    });
  });

  await test.case(FN_EXPLORE_013, async () => {
    await test.step('검색 입력칸에 "@hana_photo" 입력', async () => {
      await 검색입력열기(driver);
      await verify('[검색 입력] 화면이 노출된다', await 검색.떴나(), true, { blocker: true });
      await 검색.검색어넣기('@hana_photo');
      await verify('[@hana_photo@mastodon.maxihan.com로 이동] 줄이 노출된다', await 검색.제안줄보이나('@hana_photo@mastodon.maxihan.com로 이동', 15_000), true);
    });
  });

  await test.case(FN_EXPLORE_014, async () => {
    await test.step('검색 입력칸에 "hana_photo@mastodon.maxihan.com" 입력', async () => {
      await 검색입력열기(driver);
      await verify('[검색 입력] 화면이 노출된다', await 검색.떴나(), true, { blocker: true });
      await 검색.검색어넣기('hana_photo@mastodon.maxihan.com');
      await verify('[@hana_photo로 이동] 줄이 노출된다', await 검색.제안줄보이나('@hana_photo로 이동', 15_000), true);
    });
  });

  await test.case(FN_EXPLORE_015, async () => {
    await test.step('검색 입력칸에 "오늘" 입력', async () => {
      await 검색입력열기(driver);
      await verify('[검색 입력] 화면이 노출된다', await 검색.떴나(), true, { blocker: true });
      await 검색.검색어넣기('오늘');
      await verify('["오늘"가 포함된 게시물들] 줄이 노출된다', await 검색.제안줄보이나('“오늘”가 포함된 게시물들', 15_000), true);
      await verify('["오늘"가 포함된 사람들] 줄이 노출된다', await 검색.제안줄보이나('“오늘”가 포함된 사람들', 5_000), true);
    });
  });
});
