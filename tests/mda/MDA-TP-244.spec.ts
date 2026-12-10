import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 사용자명 } from './helpers/app.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글올리기, 내글비우기, 서버기본공개범위 } from './helpers/mastodon-api.helper.js';
import { 게시기본값되돌리기 } from './helpers/post-history.helper.js';
import { 검색입력열기, 계정설정열기, 디스플레이열기, 목록관리열기, 설정값고르기, 설정스위치맞추기, 필터목록열기 } from './helpers/profile.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 계정으로전환, 더한계정있으면로그아웃, 두번째계정더하기, 앱에계정있나, 지금계정사용자명 } from './helpers/web-login.helper.js';
import { 계정설정화면 } from './pages/account-settings.page.js';
import { 디스플레이화면 } from './pages/display.page.js';
import { 필터목록화면 } from './pages/filters.page.js';
import { 홈화면 } from './pages/home.page.js';
import { 목록관리화면 } from './pages/lists.page.js';
import { 알림설정화면 } from './pages/notification-settings.page.js';
import { 알림화면 } from './pages/notifications.page.js';
import { 게시기본값화면 } from './pages/post-defaults.page.js';
import { 검색입력화면 } from './pages/search.page.js';

const 범위이름: Record<string, string> = { public: '공개', unlisted: '제한적 공개', private: '팔로워' };
const 멘션표시 = 'QA TP244 멘션';
const 검색어 = 'qa둘째';

const FN_MULTI_011 = defineCase({
  tcId: 'MDA-FN-MULTI-011',
  name: '계정 전환 시트에서 두 번째 사용자 선택 시 두 번째 사용자 [홈] 화면이 새로 표시된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(Test timeout of 120000ms exceeded.)',
  precondition: ['두 번째 사용자 계정 추가 상태'],
  params: z.object({}),
  expected: null,
});

const FN_MULTI_013 = defineCase({
  tcId: 'MDA-FN-MULTI-013',
  held: '보류 — 남은 Fail(MDA-FN-MULTI-011 에 Blocked — 계정 추가 · 전환을 맡은 그 케이스가 한도 120초를 넘겨 마지막 실행에서 실행되지 못했고, 최종 확인 뒤 순서를 변경해 디바이스에서 다시 확인하지 못했다)',
  name: '두 번째 사용자로 전환 후 [필터] 화면 진입 시 일반 회원 필터 "스포일러"가 표시되지 않는다',
  platforms: ['android'],
  precondition: ['두 번째 사용자 계정 추가 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    secondId: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    secondPassword: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

const FN_MULTI_014 = defineCase({
  tcId: 'MDA-FN-MULTI-014',
  held: '보류 — 남은 Fail(MDA-FN-MULTI-011 에 Blocked — 계정 추가 · 전환을 맡은 그 케이스가 한도 120초를 넘겨 마지막 실행에서 실행되지 못했고, 최종 확인 뒤 순서를 변경해 디바이스에서 다시 확인하지 못했다)',
  name: '두 번째 사용자로 전환 후 [목록 관리] 화면 진입 시 일반 회원 목록 "개발 소식"이 표시되지 않는다',
  platforms: ['android'],
  precondition: ['두 번째 사용자 계정 추가 상태'],
  params: z.object({}),
  expected: null,
});

const FN_MULTI_016 = defineCase({
  tcId: 'MDA-FN-MULTI-016',
  held: '보류 — 남은 Fail(MDA-FN-MULTI-011 에 Blocked — 계정 추가 · 전환을 맡은 그 케이스가 한도 120초를 넘겨 마지막 실행에서 실행되지 못했고, 최종 확인 뒤 순서를 변경해 디바이스에서 다시 확인하지 못했다)',
  name: '두 번째 사용자로 전환 후 [게시 기본값] 화면 진입 시 게시 기본값 공개 범위가 두 번째 사용자 값으로 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 사용자 계정 추가 상태', '일반 회원 게시 기본값 공개 범위 [팔로워] 상태'],
  params: z.object({}),
  expected: null,
});

const FN_MULTI_017 = defineCase({
  tcId: 'MDA-FN-MULTI-017',
  held: '보류 — 남은 Fail(MDA-FN-MULTI-011 에 Blocked — 계정 추가 · 전환을 맡은 그 케이스가 한도 120초를 넘겨 마지막 실행에서 실행되지 못했고, 최종 확인 뒤 순서를 변경해 디바이스에서 다시 확인하지 못했다)',
  name: '두 번째 사용자로 전환 후 [알림] 탭 진입 시 일반 회원 앞으로 온 멘션 알림이 표시되지 않는다',
  platforms: ['android'],
  precondition: ['두 번째 사용자 계정 추가 상태', '두 번째 사용자가 일반 회원을 멘션한 글 1건'],
  params: z.object({}),
  expected: null,
});

const FN_MULTI_018 = defineCase({
  tcId: 'MDA-FN-MULTI-018',
  held: '보류 — 남은 Fail(Test timeout of 120000ms exceeded.)',
  name: '두 번째 사용자로 전환 후 [알림] 설정 화면 진입 시 푸시 알림 설정이 두 번째 사용자 값으로 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 사용자 계정 추가 상태', '일반 회원 푸시 알림 설정 변경 상태'],
  params: z.object({}),
  expected: null,
});

const FN_BEHAVIOR_010 = defineCase({
  tcId: 'MDA-FN-BEHAVIOR-010',
  held: '보류 — 남은 Fail(MDA-FN-MULTI-011 에 Blocked — 계정 추가 · 전환을 맡은 그 케이스가 한도 120초를 넘겨 마지막 실행에서 실행되지 못했고, 최종 확인 뒤 순서를 변경해 디바이스에서 다시 확인하지 못했다)',
  name: '두 번째 사용자로 전환 후 [디스플레이] 화면 진입 시 [열람 주의 표시] 스위치가 꺼진 상태로 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 사용자 계정 추가 상태', '일반 회원에서 [열람 주의 표시] 끔 상태'],
  params: z.object({}),
  expected: null,
});

const FN_MULTI_015 = defineCase({
  tcId: 'MDA-FN-MULTI-015',
  held: '보류 — 남은 Fail(MDA-FN-MULTI-011 에 Blocked — 계정 추가 · 전환을 맡은 그 케이스가 한도 120초를 넘겨 마지막 실행에서 실행되지 못했고, 최종 확인 뒤 순서를 변경해 디바이스에서 다시 확인하지 못했다)',
  name: '일반 회원으로 다시 전환 후 검색 입력 화면 진입 시 최근 검색에 "qa둘째"가 표시되지 않는다',
  platforms: ['android'],
  precondition: ['두 번째 사용자 계정 추가 상태', '두 번째 사용자 최근 검색 "qa둘째"'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-244',
  name: '두 번째 사용자 계정을 더해 전환하고 계정마다 따로인 화면과 설정을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_MULTI_013, FN_MULTI_014, FN_MULTI_016, FN_MULTI_017, FN_BEHAVIOR_010, FN_MULTI_015, FN_MULTI_018, FN_MULTI_011],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.secondId, params.secondPassword);
  let 부스트처음: boolean | undefined;

  await test.cleanup('더한 두 번째 사용자 계정을 빼고 일반 회원 설정 · 멘션 글을 되돌린다', async () => {
    await 홈에들어가기(driver);
    await 더한계정있으면로그아웃(driver, 둘째);
    await 디스플레이열기(driver);
    await 설정스위치맞추기(driver, '열람 주의 표시', true);
    await 게시기본값되돌리기(driver);
    if (부스트처음 !== undefined) {
      const 알림설정 = new 알림설정화면(driver);
      await 알림설정.홈에서열기(회원.아이디);
      if ((await 알림설정.체크됐나('부스트')) !== 부스트처음) await 알림설정.체크누르기('부스트');
    }
    await 홈에들어가기(driver);
    await 내글비우기(둘째, 멘션표시);
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    await verify('일반 회원 로그인 상태', await new 홈화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(FN_MULTI_013, async () => {
    await test.step('두 번째 사용자로 전환 후 [필터] 화면 진입', async () => {
      await 두번째계정더하기(driver, 둘째);
      await verify('두 번째 사용자 계정 추가 상태', await 앱에계정있나(driver, 둘째), true, { blocker: true });
      await 계정으로전환(driver, 둘째);
      await 필터목록열기(driver, 둘째.아이디);
      await verify('일반 회원 필터 "스포일러"가 표시되지 않는다', await new 필터목록화면(driver).필터보이나('스포일러'), false);
      await 홈에들어가기(driver);
    });
  });

  await test.case(FN_MULTI_014, async () => {
    await test.step('두 번째 사용자로 전환 후 [목록 관리] 화면 진입', async () => {
      await 두번째계정더하기(driver, 둘째);
      await verify('두 번째 사용자 계정 추가 상태', await 앱에계정있나(driver, 둘째), true, { blocker: true });
      await 계정으로전환(driver, 둘째);
      await 목록관리열기(driver);
      await verify('일반 회원 목록 "개발 소식"이 표시되지 않는다', await new 목록관리화면(driver).목록보이나('개발 소식'), false);
      await 홈에들어가기(driver);
    });
  });

  await test.case(FN_MULTI_016, async () => {
    await test.step('일반 회원 게시 기본값 공개 범위를 팔로워로 변경', async () => {
      await 두번째계정더하기(driver, 둘째);
      await verify('두 번째 사용자 계정 추가 상태', await 앱에계정있나(driver, 둘째), true, { blocker: true });
      await 계정으로전환(driver, 회원);
      await 계정설정열기(driver, 회원.아이디);
      await new 계정설정화면(driver).게시기본값열기();
      const 기본값 = new 게시기본값화면(driver);
      await 설정값고르기(driver, '게시 범위', '팔로워');
      await verify('일반 회원 게시 기본값 공개 범위 [팔로워] 상태', await 기본값.항목값읽기('게시 범위'), '팔로워', { blocker: true });
      await 홈에들어가기(driver);
    });
    await test.step('두 번째 사용자로 전환 후 [게시 기본값] 화면 진입', async () => {
      await 계정으로전환(driver, 둘째);
      await 계정설정열기(driver, 둘째.아이디);
      await new 계정설정화면(driver).게시기본값열기();
      const 둘째값 = 범위이름[await 서버기본공개범위(둘째)] ?? '';
      await verify('두 번째 사용자 서버 게시 범위 값이 일반 회원 값 "팔로워"와 다르다', 둘째값 !== '' && 둘째값 !== '팔로워', true, { blocker: true });
      await verify('게시 기본값 공개 범위가 두 번째 사용자 값으로 표시된다', await new 게시기본값화면(driver).항목값읽기('게시 범위'), 둘째값);
      await 홈에들어가기(driver);
    });
  });

  await test.case(FN_MULTI_017, async () => {
    await test.step('두 번째 사용자가 일반 회원을 멘션한 글 게시', async () => {
      await 두번째계정더하기(driver, 둘째);
      await verify('두 번째 사용자 계정 추가 상태', await 앱에계정있나(driver, 둘째), true, { blocker: true });
      const 멘션글 = await 글올리기(둘째, `@${사용자명(회원.아이디)} ${멘션표시}`);
      await verify('두 번째 사용자가 일반 회원을 멘션한 글 1건', 멘션글 !== '', true, { blocker: true });
    });
    await test.step('일반 회원 [알림] 탭에서 멘션 알림 확인', async () => {
      await 계정으로전환(driver, 회원);
      const 알림 = new 알림화면(driver);
      await 알림.열기();
      await verify('일반 회원 [알림] 탭에 두 번째 사용자의 멘션 알림이 표시된다', await 알림.알림뜰때까지(멘션표시, 3), true, { blocker: true });
      await 홈에들어가기(driver);
    });
    await test.step('두 번째 사용자로 전환 후 [알림] 탭 진입', async () => {
      await 계정으로전환(driver, 둘째);
      const 알림 = new 알림화면(driver);
      await 알림.열기();
      await verify('일반 회원 앞으로 온 멘션 알림이 표시되지 않는다', await 알림.알림뜰때까지(멘션표시, 3), false);
      await 홈에들어가기(driver);
    });
  });

  await test.case(FN_BEHAVIOR_010, async () => {
    await test.step('일반 회원에서 [열람 주의 표시] 끄기', async () => {
      await 두번째계정더하기(driver, 둘째);
      await verify('두 번째 사용자 계정 추가 상태', await 앱에계정있나(driver, 둘째), true, { blocker: true });
      await 계정으로전환(driver, 회원);
      await 디스플레이열기(driver);
      await 설정스위치맞추기(driver, '열람 주의 표시', false);
      await verify('일반 회원에서 [열람 주의 표시] 끔 상태', await new 디스플레이화면(driver).스위치켜졌나('열람 주의 표시'), false, { blocker: true });
      await 홈에들어가기(driver);
    });
    await test.step('두 번째 사용자로 전환 후 [디스플레이] 화면 진입', async () => {
      await 계정으로전환(driver, 둘째);
      await 디스플레이열기(driver);
      await verify('[열람 주의 표시] 스위치가 꺼진 상태로 표시된다', await new 디스플레이화면(driver).스위치켜졌나('열람 주의 표시'), false);
      await 홈에들어가기(driver);
    });
  });

  await test.case(FN_MULTI_015, async () => {
    await test.step('두 번째 사용자로 "qa둘째" 검색', async () => {
      await 두번째계정더하기(driver, 둘째);
      await verify('두 번째 사용자 계정 추가 상태', await 앱에계정있나(driver, 둘째), true, { blocker: true });
      await 계정으로전환(driver, 둘째);
      await 검색입력열기(driver);
      const 검색 = new 검색입력화면(driver);
      await 검색.검색어넣기(검색어);
      await 검색.완료키누르기();
      await 홈에들어가기(driver);
      await 검색입력열기(driver);
      await verify('두 번째 사용자 최근 검색 "qa둘째"', await new 검색입력화면(driver).제안줄보이나(검색어, 5_000), true, { blocker: true });
      await 홈에들어가기(driver);
    });
    await test.step('일반 회원으로 다시 전환 후 검색 입력 화면 진입', async () => {
      await 계정으로전환(driver, 회원);
      await 검색입력열기(driver);
      await verify('최근 검색에 "qa둘째"가 표시되지 않는다', await new 검색입력화면(driver).제안줄보이나(검색어, 3_000), false);
      await 홈에들어가기(driver);
    });
  });

  await test.case(FN_MULTI_018, async () => {
    let 둘째값 = true;
    await test.step('두 번째 사용자 [부스트] 푸시 알림 값 읽기', async () => {
      await 두번째계정더하기(driver, 둘째);
      await verify('두 번째 사용자 계정 추가 상태', await 앱에계정있나(driver, 둘째), true, { blocker: true });
      await 계정으로전환(driver, 둘째);
      const 알림설정 = new 알림설정화면(driver);
      await 알림설정.홈에서열기(둘째.아이디);
      둘째값 = await 알림설정.체크됐나('부스트');
      await 홈에들어가기(driver);
    });
    await test.step('일반 회원 [부스트] 푸시 알림 변경', async () => {
      await 계정으로전환(driver, 회원);
      const 알림설정 = new 알림설정화면(driver);
      await 알림설정.홈에서열기(회원.아이디);
      부스트처음 = await 알림설정.체크됐나('부스트');
      if (부스트처음 === 둘째값) await 알림설정.체크누르기('부스트');
      await verify('일반 회원 푸시 알림 설정 변경 상태', await 알림설정.체크됐나('부스트'), !둘째값, { blocker: true });
      await 홈에들어가기(driver);
    });
    await test.step('두 번째 사용자로 전환 후 [알림] 설정 화면 진입', async () => {
      await 계정으로전환(driver, 둘째);
      const 알림설정 = new 알림설정화면(driver);
      await 알림설정.홈에서열기(둘째.아이디);
      await verify('푸시 알림 설정이 두 번째 사용자 값으로 표시된다', await 알림설정.체크됐나('부스트'), 둘째값);
      await 홈에들어가기(driver);
    });
  });

  await test.case(FN_MULTI_011, async () => {
    await test.step('두 번째 사용자 계정 추가', async () => {
      await 두번째계정더하기(driver, 둘째);
      await 계정으로전환(driver, 회원);
      await verify('두 번째 사용자 계정 추가 상태', await 앱에계정있나(driver, 둘째), true, { blocker: true });
    });
    await test.step('계정 전환 시트에서 두 번째 사용자 선택', async () => {
      await 계정으로전환(driver, 둘째);
      await verify('두 번째 사용자 [홈] 화면이 새로 표시된다', (await 지금계정사용자명(driver)).startsWith(`@${사용자명(둘째.아이디)}@`), true);
    });
  });
});
