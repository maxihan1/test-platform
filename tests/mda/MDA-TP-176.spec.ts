import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 사용자명 } from './helpers/app.helper.js';
import { 탭줄로돌아가기, 홈으로 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 계정전환시트 } from './pages/account-switcher.page.js';
import { 디스플레이화면 } from './pages/display.page.js';
import { 둘러보기화면 } from './pages/explore.page.js';
import { 홈화면 } from './pages/home.page.js';
import { 검색입력화면 } from './pages/search.page.js';
import { 설정화면 } from './pages/settings.page.js';

const FN_MULTI_001 = defineCase({
  tcId: 'MDA-FN-MULTI-001',
  name: '[계정 전환 시트] 화면 계정 전환 시트에서 두 번째 사용자 선택 시 두 번째 사용자 [홈] 화면이 새로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자 계정 추가 상태'],
  held: '보류 — 다른 앱 로그인 — 두 번째 계정을 앱에 더하려면 Chrome 웹 로그인을 끝까지 해야 한다',
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

const FN_MULTI_002 = defineCase({
  tcId: 'MDA-FN-MULTI-002',
  name: '[계정 전환 시트] 화면 시작 화면에서 두 번째 사용자로 로그인 시 계정 전환 시트에 두 번째 사용자 줄이 추가된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 계정 전환 시트 [계정 추가]로 진입한 시작 화면'],
  held: '보류 — 다른 앱 로그인 — 두 번째 계정을 앱에 더하려면 Chrome 웹 로그인을 끝까지 해야 한다',
  params: z.object({}),
  expected: null,
});

const FN_MULTI_003 = defineCase({
  tcId: 'MDA-FN-MULTI-003',
  name: '[계정 전환 시트] 화면 [계정 추가]로 일반 회원 다시 로그인 시 계정 전환 시트에 일반 회원 줄이 1개만 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원 저장 상태'],
  held: '보류 — 다른 앱 로그인 — 두 번째 계정을 앱에 더하려면 Chrome 웹 로그인을 끝까지 해야 한다',
  params: z.object({}),
  expected: null,
});

const FN_BEHAVIOR_001 = defineCase({
  tcId: 'MDA-FN-BEHAVIOR-001',
  name: '[디스플레이] 화면 두 번째 사용자로 전환 후 [디스플레이] 화면 진입 시 [열람 주의 표시] 스위치가 꺼진 상태로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자 계정 추가 상태; 일반 회원에서 [열람 주의 표시] 끔 상태'],
  held: '보류 — 다른 앱 로그인 — 두 번째 계정을 앱에 더하려면 Chrome 웹 로그인을 끝까지 해야 한다',
  params: z.object({}),
  expected: null,
});

const FN_EXPLORE_007 = defineCase({
  tcId: 'MDA-FN-EXPLORE-007',
  name: '[검색 입력] 화면 두 번째 사용자로 전환 후 검색 입력 화면 진입 시 최근 검색에 "카페"가 표시되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자 계정 추가 상태; 일반 회원 최근 검색 "카페"'],
  held: '보류 — 다른 앱 로그인 — 두 번째 계정을 앱에 더하려면 Chrome 웹 로그인을 끝까지 해야 한다',
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-176',
  name: '두 번째 계정을 더해 계정을 바꾸고 같은 계정을 다시 로그인해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_MULTI_001, FN_MULTI_002, FN_MULTI_003, FN_BEHAVIOR_001, FN_EXPLORE_007],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 전환 = new 계정전환시트(driver);
  const 둘째이름 = 사용자명(둘째.아이디);
  const 회원이름 = 사용자명(회원.아이디);

  const 시트열기 = async (): Promise<void> => {
    await 탭줄로돌아가기(driver);
    await 전환.프로필탭에서열기();
  };
  const 계정바꾸기 = async (이름: string): Promise<void> => {
    await 시트열기();
    await 전환.계정누르기(이름);
    await 홈에들어가기(driver);
  };

  await test.cleanup('치울 것 없음 — 끝에서 일반 회원 계정으로 되돌린다', async () => undefined);

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_MULTI_001, async () => {
    await test.step('계정 전환 시트에서 두 번째 사용자 선택', async () => {
      await 시트열기();
      await verify('[계정 전환 시트] 화면이 노출된다', await 전환.떴나(), true, { blocker: true });
      await 전환.계정누르기(둘째이름);
      await verify('두 번째 사용자 [홈] 화면이 새로 표시된다', await new 홈화면(driver).떴나(30_000), true);
      await 계정바꾸기(회원이름);
    });
  });

  await test.case(FN_MULTI_002, async () => {
    await test.step('시작 화면에서 두 번째 사용자로 로그인', async () => {
      await 시트열기();
      await verify('[계정 전환 시트] 화면이 노출된다', await 전환.떴나(), true, { blocker: true });
      await verify('계정 전환 시트에 두 번째 사용자 줄이 추가된다', (await 전환.사용자명들()).some((글) => 글.includes(둘째이름)), true);
      await driver.back();
    });
  });

  await test.case(FN_MULTI_003, async () => {
    await test.step('[계정 추가]로 일반 회원 다시 로그인', async () => {
      await 시트열기();
      await verify('[계정 전환 시트] 화면이 노출된다', await 전환.떴나(), true, { blocker: true });
      await verify('계정 전환 시트에 일반 회원 줄이 1개만 표시된다', (await 전환.사용자명들()).filter((글) => 글.includes(회원이름)).length, 1);
      await driver.back();
    });
  });

  await test.case(FN_BEHAVIOR_001, async () => {
    await test.step('두 번째 사용자로 전환 후 [디스플레이] 화면 진입', async () => {
      await 계정바꾸기(둘째이름);
      await 홈으로(driver);
      const 설정 = new 설정화면(driver);
      await 설정.홈에서열기();
      await 설정.디스플레이열기();
      const 화면 = new 디스플레이화면(driver);
      await verify('[디스플레이] 화면이 노출된다', await 화면.떴나(), true, { blocker: true });
      await verify('[열람 주의 표시] 스위치가 꺼진 상태로 표시된다', await 화면.스위치켜졌나('열람 주의 표시'), false);
      await 계정바꾸기(회원이름);
    });
  });

  await test.case(FN_EXPLORE_007, async () => {
    await test.step('두 번째 사용자로 전환 후 검색 입력 화면 진입', async () => {
      await 계정바꾸기(둘째이름);
      const 둘러보기 = new 둘러보기화면(driver);
      await 둘러보기.열기();
      await 둘러보기.검색창누르기();
      const 검색 = new 검색입력화면(driver);
      await verify('[검색 입력] 화면이 노출된다', await 검색.떴나(), true, { blocker: true });
      await verify('최근 검색에 "카페"가 표시되지 않는다', await 검색.제안줄보이나('카페', 3_000), false);
      await 계정바꾸기(회원이름);
    });
  });
});
