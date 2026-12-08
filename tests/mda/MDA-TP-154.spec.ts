import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 검색결과열기, 검색입력열기, 검색제안줄누르기, 사람제안수, 해시태그제안줄수 } from './helpers/profile.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글올리기, 내글비우기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 해시태그타임라인화면 } from './pages/hashtag-timeline.page.js';
import { 프로필화면 } from './pages/profile.page.js';
import { 검색결과화면 } from './pages/search-results.page.js';
import { 검색입력화면 } from './pages/search.page.js';

const FN_EXPLORE_016 = defineCase({
  tcId: 'MDA-FN-EXPLORE-016',
  name: '[검색 입력] 화면 검색 입력칸에 "hana" 입력 후 0.5초 대기 시 검색 줄 아래에 [hana_photo] 사람 결과가 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 검색 입력 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});
const UI_EXPLORE_011 = defineCase({
  tcId: 'MDA-UI-EXPLORE-011',
  name: 'hana_photo 프로필로 이동한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 검색어 "hana" 서버 결과 표시 상태', '일반 회원 로그인 상태; 검색어 "카페" 서버 결과 표시 상태'],
  params: z.object({}),
  expected: null,
});
const FN_EXPLORE_017 = defineCase({
  tcId: 'MDA-FN-EXPLORE-017',
  name: '[검색 입력] 화면 검색 입력칸에 "dn_len" 입력 후 0.5초 대기 시 사람 결과가 2개 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 검색 입력 화면; 이름에 "dn_len"이 든 계정 2명'],
  techniques: ['경계값 분석'],
  params: z.object({}),
  expected: null,
});
const FN_EXPLORE_018 = defineCase({
  tcId: 'MDA-FN-EXPLORE-018',
  name: '[검색 입력] 화면 검색 입력칸에 "qa_" 입력 후 0.5초 대기 시 사람 결과가 2개 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 검색 입력 화면; 이름에 "qa_"가 든 계정 3명 이상'],
  techniques: ['경계값 분석'],
  params: z.object({}),
  expected: null,
});
const FN_EXPLORE_020 = defineCase({
  tcId: 'MDA-FN-EXPLORE-020',
  name: '[검색 입력] 화면 검색 입력칸에 "qatag" 입력 후 0.5초 대기 시 해시태그 결과가 2개 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 검색 입력 화면; 두 번째 사용자가 #qatagone · #qatagtwo · #qatagthree 가 든 글 1건 게시'],
  techniques: ['경계값 분석'],
  params: z.object({}),
  expected: null,
});
const FN_EXPLORE_019 = defineCase({
  tcId: 'MDA-FN-EXPLORE-019',
  name: '[검색 입력] 화면 검색 입력칸에 "qatwo" 입력 후 0.5초 대기 시 해시태그 결과가 2개 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 검색 입력 화면; 두 번째 사용자가 #qatwoa · #qatwob 가 든 글 1건 게시'],
  techniques: ['경계값 분석'],
  params: z.object({}),
  expected: null,
});
const FN_EXPLORE_021 = defineCase({
  tcId: 'MDA-FN-EXPLORE-021',
  name: '[검색 결과] 화면 "zzqx0000" 결과 화면 [사람] 탭 선택 시 "검색어에 대한 결과를 찾을 수 없습니다" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 검색어 "zzqx0000" 결과 화면'],
  techniques: ['경계값 분석'],
  params: z.object({}),
  expected: null,
});
const FN_EXPLORE_022 = defineCase({
  tcId: 'MDA-FN-EXPLORE-022',
  name: '[검색 결과] 화면 "hana_photo" 결과 화면 [사람] 탭 선택 시 [사람] 탭에 hana_photo 계정 줄 1건이 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 검색어 "hana_photo" 결과 화면'],
  techniques: ['경계값 분석'],
  params: z.object({}),
  expected: null,
});
export const procedure = defineProcedure({
  procId: 'MDA-TP-154',
  name: '검색어를 입력해 서버 결과 개수를 보고 결과 줄을 눌러 이동한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_EXPLORE_016, UI_EXPLORE_011, FN_EXPLORE_017, FN_EXPLORE_018, FN_EXPLORE_020, FN_EXPLORE_019, FN_EXPLORE_021, FN_EXPLORE_022],
});

test(procedure, async ({ driver, params }) => {
  const 검색 = new 검색입력화면(driver);
  const 결과 = new 검색결과화면(driver);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);

  await test.cleanup('두 번째 사용자가 올린 해시태그 글 삭제', async () => {
    await 내글비우기(둘째, 'QA MDA-TP-154');
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_EXPLORE_016, async () => {
    await test.step('검색 입력칸에 "hana" 입력 후 0.5초 대기', async () => {
      await 검색입력열기(driver);
      await verify('[검색 입력] 화면이 노출된다', await 검색.떴나(), true, { blocker: true });
      await 검색.검색어넣기('hana');
      await verify('검색 줄 아래에 [hana_photo] 사람 결과가 표시된다', (await 검색.사람결과들(15_000)).includes('@hana_photo'), true);
    });
  });

  await test.case(UI_EXPLORE_011, async () => {
    await test.step('"hana" 서버 결과 표시', async () => {
      await 검색입력열기(driver);
      await verify('[검색 입력] 화면이 노출된다', await 검색.떴나(), true, { blocker: true });
      await 검색.검색어넣기('hana');
      await verify('[hana_photo] 사람 결과 줄이 노출된다', (await 검색.사람결과들(15_000)).includes('@hana_photo'), true, { blocker: true });
    });
    await test.step('[hana_photo] 사람 결과 줄 선택', async () => {
      await 검색.사람결과누르기('hana_photo');
      await verify('hana_photo 프로필로 이동한다', (await new 프로필화면(driver).계정이름읽기()).startsWith('@hana_photo'), true);
    });
    await test.step('[#카페] 해시태그 결과 줄 선택', async () => {
      await 검색입력열기(driver);
      await 검색.검색어넣기('카페');
      await 검색제안줄누르기(driver, '카페');
      await verify('#카페 해시태그 타임라인으로 이동한다', (await new 해시태그타임라인화면(driver).제목읽기()).includes('카페'), true);
    });
  });

  await test.case(FN_EXPLORE_017, async () => {
    await test.step('검색 입력칸에 "dn_len" 입력 후 0.5초 대기', async () => {
      await 검색입력열기(driver);
      await verify('[검색 입력] 화면이 노출된다', await 검색.떴나(), true, { blocker: true });
      await 검색.검색어넣기('dn_len');
      await verify('사람 결과가 2개 표시된다', await 사람제안수(driver, 'dn_len'), 2);
    });
  });

  await test.case(FN_EXPLORE_018, async () => {
    await test.step('검색 입력칸에 "qa_" 입력 후 0.5초 대기', async () => {
      await 검색입력열기(driver);
      await verify('[검색 입력] 화면이 노출된다', await 검색.떴나(), true, { blocker: true });
      await 검색.검색어넣기('qa_');
      await verify('사람 결과가 2개 표시된다', await 사람제안수(driver, 'qa_'), 2);
    });
  });

  await test.case(FN_EXPLORE_020, async () => {
    await test.step('두 번째 사용자 #qatag 해시태그 세 개 글 게시', async () => {
      await 글올리기(둘째, 'QA MDA-TP-154 #qatagone #qatagtwo #qatagthree');
    });
    await test.step('검색 입력칸에 "qatag" 입력 후 0.5초 대기', async () => {
      await 검색입력열기(driver);
      await verify('[검색 입력] 화면이 노출된다', await 검색.떴나(), true, { blocker: true });
      await 검색.검색어넣기('qatag');
      await verify('해시태그 결과가 2개 표시된다', await 해시태그제안줄수(driver, 'qatag'), 2);
    });
  });

  await test.case(FN_EXPLORE_019, async () => {
    await test.step('두 번째 사용자 #qatwo 해시태그 두 개 글 게시', async () => {
      await 글올리기(둘째, 'QA MDA-TP-154 #qatwoa #qatwob');
    });
    await test.step('검색 입력칸에 "qatwo" 입력 후 0.5초 대기', async () => {
      await 검색입력열기(driver);
      await verify('[검색 입력] 화면이 노출된다', await 검색.떴나(), true, { blocker: true });
      await 검색.검색어넣기('qatwo');
      await verify('해시태그 결과가 2개 표시된다', await 해시태그제안줄수(driver, 'qatwo'), 2);
    });
  });

  await test.case(FN_EXPLORE_021, async () => {
    await test.step('"zzqx0000" 검색 후 결과 화면 진입', async () => {
      await 검색결과열기(driver, 'zzqx0000');
    });
    await test.step('"zzqx0000" 결과 화면 [사람] 탭 선택', async () => {
      await verify('[검색 결과] 화면이 노출된다', await 결과.떴나(), true, { blocker: true });
      await 결과.탭누르기('사람');
      await verify('"검색어에 대한 결과를 찾을 수 없습니다" 문구가 노출된다', await 결과.빈안내읽기(), '검색어에 대한 결과를 찾을 수 없습니다');
    });
  });

  await test.case(FN_EXPLORE_022, async () => {
    await test.step('"hana_photo" 검색 후 결과 화면 진입', async () => {
      await 검색결과열기(driver, 'hana_photo');
    });
    await test.step('"hana_photo" 결과 화면 [사람] 탭 선택', async () => {
      await verify('[검색 결과] 화면이 노출된다', await 결과.떴나(), true, { blocker: true });
      await 결과.탭누르기('사람');
      await verify('[사람] 탭에 hana_photo 계정 줄 1건이 표시된다', (await 결과.사람결과들(15_000)).filter((글) => 글.startsWith('@hana_photo')).length, 1);
      await verify('"검색어에 대한 결과를 찾을 수 없습니다" 문구가 노출되지 않는다', await 결과.빈안내보이나(0), false);
    });
  });
});
