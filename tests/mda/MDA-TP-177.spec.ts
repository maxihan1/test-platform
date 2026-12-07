import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 사용자명 } from './helpers/app.helper.js';
import { 탭줄로돌아가기, 홈으로 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글올리기, 내글비우기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 계정설정화면 } from './pages/account-settings.page.js';
import { 계정전환시트 } from './pages/account-switcher.page.js';
import { 둘러보기화면 } from './pages/explore.page.js';
import { 필터목록화면 } from './pages/filters.page.js';
import { 홈화면 } from './pages/home.page.js';
import { 목록관리화면 } from './pages/lists.page.js';
import { 알림설정화면 } from './pages/notification-settings.page.js';
import { 알림화면 } from './pages/notifications.page.js';
import { 게시기본값화면 } from './pages/post-defaults.page.js';
import { 검색입력화면 } from './pages/search.page.js';
import { 설정화면 } from './pages/settings.page.js';

const FN_MULTI_005 = defineCase({
  tcId: 'MDA-FN-MULTI-005',
  name: '[필터] 화면 두 번째 사용자로 전환 후 [필터] 화면 진입 시 일반 회원 필터 "스포일러"가 표시되지 않는다',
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

const FN_MULTI_006 = defineCase({
  tcId: 'MDA-FN-MULTI-006',
  name: '[목록 관리] 화면 두 번째 사용자로 전환 후 [목록 관리] 화면 진입 시 일반 회원 목록 "개발 소식"이 표시되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자 계정 추가 상태'],
  held: '보류 — 다른 앱 로그인 — 두 번째 계정을 앱에 더하려면 Chrome 웹 로그인을 끝까지 해야 한다',
  params: z.object({}),
  expected: null,
});

const FN_MULTI_007 = defineCase({
  tcId: 'MDA-FN-MULTI-007',
  name: '[검색 입력] 화면 일반 회원으로 다시 전환 후 검색 입력 화면 진입 시 최근 검색에 "qa둘째"가 표시되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자 계정 추가 상태; 두 번째 사용자 최근 검색 "qa둘째"'],
  held: '보류 — 다른 앱 로그인 — 두 번째 계정을 앱에 더하려면 Chrome 웹 로그인을 끝까지 해야 한다',
  params: z.object({}),
  expected: null,
});

const FN_MULTI_008 = defineCase({
  tcId: 'MDA-FN-MULTI-008',
  name: '[게시 기본값] 화면 두 번째 사용자로 전환 후 [게시 기본값] 화면 진입 시 게시 기본값 공개 범위가 두 번째 사용자 값으로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자 계정 추가 상태; 일반 회원 게시 기본값 공개 범위 [팔로워] 상태'],
  held: '보류 — 다른 앱 로그인 — 두 번째 계정을 앱에 더하려면 Chrome 웹 로그인을 끝까지 해야 한다',
  params: z.object({}),
  expected: null,
});

const FN_MULTI_009 = defineCase({
  tcId: 'MDA-FN-MULTI-009',
  name: '[알림] 화면 두 번째 사용자로 전환 후 [알림] 탭 진입 시 일반 회원 앞으로 온 멘션 알림이 표시되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자 계정 추가 상태; 두 번째 사용자가 일반 회원을 멘션한 글 1건'],
  held: '보류 — 다른 앱 로그인 — 두 번째 계정을 앱에 더하려면 Chrome 웹 로그인을 끝까지 해야 한다',
  params: z.object({}),
  expected: null,
});

const FN_MULTI_010 = defineCase({
  tcId: 'MDA-FN-MULTI-010',
  name: '[알림 설정] 화면 두 번째 사용자로 전환 후 [알림] 설정 화면 진입 시 푸시 알림 설정이 두 번째 사용자 값으로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자 계정 추가 상태; 일반 회원 푸시 알림 설정 변경 상태'],
  held: '보류 — 다른 앱 로그인 — 두 번째 계정을 앱에 더하려면 Chrome 웹 로그인을 끝까지 해야 한다',
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-177',
  name: '두 번째 계정으로 바꿔 계정마다 따로 저장되는 값을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_MULTI_005, FN_MULTI_006, FN_MULTI_007, FN_MULTI_008, FN_MULTI_009, FN_MULTI_010],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 전환 = new 계정전환시트(driver);
  const 설정 = new 설정화면(driver);
  const 계정설정 = new 계정설정화면(driver);
  const 둘째이름 = 사용자명(둘째.아이디);
  const 회원이름 = 사용자명(회원.아이디);
  const 멘션글 = 'QA MDA-TP-177 멘션';

  const 계정바꾸기 = async (이름: string): Promise<void> => {
    await 탭줄로돌아가기(driver);
    await 전환.프로필탭에서열기();
    await 전환.계정누르기(이름);
    await 홈에들어가기(driver);
  };
  const 둘째계정설정열기 = async (): Promise<void> => {
    await 계정바꾸기(둘째이름);
    await 홈으로(driver);
    await 설정.홈에서열기();
    await 설정.계정줄누르기(둘째.아이디);
  };

  await test.cleanup('두 번째 사용자가 올린 QA MDA-TP-177 글 삭제', async () => {
    await 내글비우기(둘째, 'QA MDA-TP-177');
  });

  await test.step('홈 화면 진입', async () => {
    await 글올리기(둘째, `@${회원이름} ${멘션글}`);
    await 홈에들어가기(driver);
  });

  await test.case(FN_MULTI_005, async () => {
    await test.step('두 번째 사용자로 전환 후 [필터] 화면 진입', async () => {
      await 둘째계정설정열기();
      await 계정설정.항목누르기('필터');
      const 필터 = new 필터목록화면(driver);
      await verify('[필터] 화면이 노출된다', await 필터.떴나(), true, { blocker: true });
      await verify('일반 회원 필터 "스포일러"가 표시되지 않는다', await 필터.필터보이나('스포일러', 3_000), false);
      await 계정바꾸기(회원이름);
    });
  });

  await test.case(FN_MULTI_006, async () => {
    await test.step('두 번째 사용자로 전환 후 [목록 관리] 화면 진입', async () => {
      await 계정바꾸기(둘째이름);
      const 홈 = new 홈화면(driver);
      await 홈.드롭다운열기();
      await 홈.드롭다운항목누르기('목록');
      const 목록 = new 목록관리화면(driver);
      await verify('[목록 관리] 화면 목록이 표시된다', await 목록.떴나(), true, { blocker: true });
      await verify('일반 회원 목록 "개발 소식"이 표시되지 않는다', await 목록.목록보이나('개발 소식', 3_000), false);
      await 계정바꾸기(회원이름);
    });
  });

  await test.case(FN_MULTI_007, async () => {
    await test.step('일반 회원으로 다시 전환 후 검색 입력 화면 진입', async () => {
      await 계정바꾸기(회원이름);
      const 둘러보기 = new 둘러보기화면(driver);
      await 둘러보기.열기();
      await 둘러보기.검색창누르기();
      const 검색 = new 검색입력화면(driver);
      await verify('[검색 입력] 화면이 노출된다', await 검색.떴나(), true, { blocker: true });
      await verify('최근 검색에 "qa둘째"가 표시되지 않는다', await 검색.제안줄보이나('qa둘째', 3_000), false);
    });
  });

  await test.case(FN_MULTI_008, async () => {
    await test.step('두 번째 사용자로 전환 후 [게시 기본값] 화면 진입', async () => {
      await 둘째계정설정열기();
      await 계정설정.게시기본값열기();
      const 기본값 = new 게시기본값화면(driver);
      await verify('[게시 기본값] 화면이 노출된다', await 기본값.떴나(), true, { blocker: true });
      await verify('게시 기본값 공개 범위가 두 번째 사용자 값으로 표시된다', await 기본값.항목값읽기('공개 범위'), '공개');
      await 계정바꾸기(회원이름);
    });
  });

  await test.case(FN_MULTI_009, async () => {
    await test.step('두 번째 사용자로 전환 후 [알림] 탭 진입', async () => {
      await 계정바꾸기(둘째이름);
      const 알림 = new 알림화면(driver);
      await 알림.열기();
      await verify('[알림] 화면이 노출된다', await 알림.떴나(), true, { blocker: true });
      await verify('일반 회원 앞으로 온 멘션 알림이 표시되지 않는다', await 알림.알림뜰때까지(멘션글, 3), false);
      await 계정바꾸기(회원이름);
    });
  });

  await test.case(FN_MULTI_010, async () => {
    await test.step('두 번째 사용자로 전환 후 [알림] 설정 화면 진입', async () => {
      await 계정바꾸기(둘째이름);
      const 알림설정 = new 알림설정화면(driver);
      await 홈으로(driver);
      await 알림설정.홈에서열기(둘째.아이디);
      await verify('[알림 설정] 화면이 노출된다', await 알림설정.떴나(), true, { blocker: true });
      await verify('푸시 알림 설정이 두 번째 사용자 값으로 표시된다', await 알림설정.체크됐나('부스트'), true);
      await 계정바꾸기(회원이름);
    });
  });
});
