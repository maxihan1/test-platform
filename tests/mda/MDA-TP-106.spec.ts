import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 홈드롭다운버튼보이나, 홈피드로돌아가기 } from './helpers/signup.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 글쓰기화면 } from './pages/compose.page.js';
import { 홈화면 } from './pages/home.page.js';
import { 목록타임라인화면 } from './pages/list-timeline.page.js';

const UI_HOME_001 = defineCase({
  tcId: 'MDA-UI-HOME-001',
  name: '상단 제목에 "홈" 이 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [홈] 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const UI_HOME_002 = defineCase({
  tcId: 'MDA-UI-HOME-002',
  name: '[홈] 항목이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [홈] 화면; 홈 드롭다운 펼침 상태'],
  params: z.object({}),
  expected: null,
});

const UI_HOME_003 = defineCase({
  tcId: 'MDA-UI-HOME-003',
  name: '"개발 소식" 목록이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [홈] 화면; 홈 드롭다운 [목록] 하위 펼침 상태'],
  params: z.object({}),
  expected: null,
});

const UI_HOME_005 = defineCase({
  tcId: 'MDA-UI-HOME-005',
  name: '"오늘의사진" 해시태그가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [홈] 화면; 홈 드롭다운 [팔로우 중인 해시태그] 하위 펼침 상태'],
  params: z.object({}),
  expected: null,
});

const FN_HOME_009 = defineCase({
  tcId: 'MDA-FN-HOME-009',
  name: '[홈] 화면 홈 드롭다운 [목록] 항목 선택 시 "개발 소식" 이 "친구" 보다 위에 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [홈] 화면; 시드 목록 "개발 소식" · "친구"'],
  params: z.object({}),
  expected: null,
});

const FN_HOME_027 = defineCase({
  tcId: 'MDA-FN-HOME-027',
  name: '[홈] 화면 [홈] 화면 상단 제목 선택 시 드롭다운에 [실시간 피드] 항목이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [홈] 화면; 서버 라이브 피드 공개 상태'],
  params: z.object({}),
  expected: null,
});

const UI_HOME_008 = defineCase({
  tcId: 'MDA-UI-HOME-008',
  name: '"이것들은 해당 서버(mastodon.maxihan.com)에 있는 모든 사용자가 작성한 전체 게시물입니다." 배너가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [실시간 피드] 보는 상태'],
  params: z.object({}),
  expected: null,
});

const UI_HOME_007 = defineCase({
  tcId: 'MDA-UI-HOME-007',
  name: '상단에 [목록 관리] 연필 아이콘이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; "개발 소식" 목록 피드 보는 상태'],
  params: z.object({}),
  expected: null,
});

const FN_HOME_011 = defineCase({
  tcId: 'MDA-FN-HOME-011',
  name: '[새 게시물] 화면 [홈] 화면 오른쪽 아래 글쓰기 버튼 선택 시 [새 게시물] 화면이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [홈] 화면'],
  params: z.object({}),
  expected: null,
});

const FN_HOME_028 = defineCase({
  tcId: 'MDA-FN-HOME-028',
  name: '[홈] 화면 라이브 피드 비활성 서버에서 상단 제목 선택 시 드롭다운에 [실시간 피드] 항목이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [홈] 화면; 서버 라이브 피드 비활성 상태'],
  techniques: ['동등 분할'],
  held: '보류 — 테스트 계정 없음 — 관리자 계정은 웹 로그인이 2단계 인증 화면에 머물러 토큰을 못 받는다',
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-106',
  name: '홈 드롭다운을 열어 피드 항목과 목록 · 해시태그 하위를 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_HOME_001, UI_HOME_002, UI_HOME_003, UI_HOME_005, FN_HOME_009, FN_HOME_027, UI_HOME_008, UI_HOME_007, FN_HOME_011, FN_HOME_028],
});

test(procedure, async ({ driver }) => {
  const 홈 = new 홈화면(driver);

  await test.cleanup('치울 것 없음 — 케이스마다 홈 피드를 [홈]으로 맞추고 시작한다', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_HOME_001, async () => {
    await test.step('[홈] 화면 상단 제목 영역 진입', async () => {
      await 홈피드로돌아가기(driver);
      await verify('[홈] 화면 글쓰기 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
      await verify('상단 제목에 "홈" 이 표시된다', await 홈.제목읽기(), '홈');
      await verify('상단 제목 옆에 드롭다운 화살표가 노출된다', await 홈드롭다운버튼보이나(driver), true);
    });
  });

  await test.case(UI_HOME_002, async () => {
    await test.step('홈 드롭다운 진입', async () => {
      await 홈피드로돌아가기(driver);
      await verify('[홈] 화면 글쓰기 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
      await 홈.드롭다운열기();
      await verify('[홈] 항목이 노출된다', await 홈.드롭다운항목보이나('홈'), true);
      await verify('[실시간 피드] 항목이 노출된다', await 홈.드롭다운항목보이나('실시간 피드'), true);
      await verify('[목록] 항목이 노출된다', await 홈.드롭다운항목보이나('목록'), true);
      await verify('[팔로우 중인 해시태그] 항목이 노출된다', await 홈.드롭다운항목보이나('팔로우 중인 해시태그'), true);
    });
  });

  await test.case(UI_HOME_003, async () => {
    await test.step('드롭다운 [목록] 하위 진입', async () => {
      await 홈피드로돌아가기(driver);
      await verify('[홈] 화면 글쓰기 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
      await 홈.드롭다운열기();
      await 홈.드롭다운항목누르기('목록');
      await verify('"개발 소식" 목록이 노출된다', await 홈.드롭다운항목보이나('개발 소식', 10_000), true);
      await verify('"친구" 목록이 노출된다', await 홈.드롭다운항목보이나('친구'), true);
      await verify('[목록 만들기] 항목이 노출된다', await 홈.드롭다운항목보이나('목록 만들기'), true);
      await verify('[목록 관리] 항목이 노출된다', await 홈.드롭다운항목보이나('목록 관리'), true);
    });
  });

  await test.case(UI_HOME_005, async () => {
    await test.step('드롭다운 [팔로우 중인 해시태그] 하위 진입', async () => {
      await 홈피드로돌아가기(driver);
      await verify('[홈] 화면 글쓰기 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
      await 홈.드롭다운열기();
      await 홈.드롭다운항목누르기('팔로우 중인 해시태그');
      await verify('"오늘의사진" 해시태그가 노출된다', await 홈.드롭다운항목보이나('#오늘의사진', 10_000), true);
      await verify('"카페" 해시태그가 노출된다', await 홈.드롭다운항목보이나('#카페'), true);
      await verify('[해시태그 관리] 항목이 노출된다', await 홈.드롭다운항목보이나('해시태그 관리'), true);
    });
  });

  await test.case(FN_HOME_009, async () => {
    await test.step('홈 드롭다운 [목록] 항목 선택', async () => {
      await 홈피드로돌아가기(driver);
      await verify('[홈] 화면 글쓰기 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
      await 홈.드롭다운열기();
      await 홈.드롭다운항목누르기('목록');
      await 홈.드롭다운항목보이나('목록 관리', 10_000);
      const 항목들 = await 홈.드롭다운글자들();
      const 개발 = 항목들.indexOf('개발 소식');
      const 친구 = 항목들.indexOf('친구');
      await verify('"개발 소식" 이 "친구" 보다 위에 표시된다', 개발 >= 0 && 친구 >= 0 && 개발 < 친구, true);
    });
  });

  await test.case(FN_HOME_027, async () => {
    await test.step('[홈] 화면 상단 제목 선택', async () => {
      await 홈피드로돌아가기(driver);
      await verify('[홈] 화면 글쓰기 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
      await 홈.드롭다운열기();
      await verify('드롭다운에 [실시간 피드] 항목이 노출된다', await 홈.드롭다운항목보이나('실시간 피드'), true);
    });
  });

  await test.case(UI_HOME_008, async () => {
    await test.step('[실시간 피드] 진입', async () => {
      await 홈피드로돌아가기(driver);
      await verify('[홈] 화면 글쓰기 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
      await 홈.드롭다운열기();
      await 홈.드롭다운항목누르기('실시간 피드');
      await verify(
        '"이것들은 해당 서버(mastodon.maxihan.com)에 있는 모든 사용자가 작성한 전체 게시물입니다." 배너가 노출된다',
        await 홈.배너읽기(),
        '이것들은 해당 서버(mastodon.maxihan.com)에 있는 모든 사용자가 작성한 전체 게시물입니다.',
      );
    });
  });

  await test.case(UI_HOME_007, async () => {
    await test.step('"개발 소식" 목록 피드 상단 진입', async () => {
      await 홈피드로돌아가기(driver);
      await verify('[홈] 화면 글쓰기 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
      await 홈.드롭다운열기();
      await 홈.드롭다운항목누르기('목록');
      await 홈.드롭다운항목누르기('개발 소식');
      const 목록피드 = new 목록타임라인화면(driver);
      await verify('상단에 [목록 관리] 연필 아이콘이 노출된다', await 목록피드.관리버튼보이나(15_000), true);
    });
  });

  await test.case(FN_HOME_011, async () => {
    await test.step('[홈] 화면 오른쪽 아래 글쓰기 버튼 선택', async () => {
      await 홈피드로돌아가기(driver);
      await verify('[홈] 화면 글쓰기 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
      const 글쓰기 = new 글쓰기화면(driver);
      await 글쓰기.홈에서열기();
      await verify('[새 게시물] 화면이 노출된다', await 글쓰기.떴나(), true);
    });
  });

  await test.case(FN_HOME_028, async () => {
    await test.step('라이브 피드 비활성 서버에서 상단 제목 선택', async () => {
      await 홈피드로돌아가기(driver);
      await verify('[홈] 화면 글쓰기 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
      await 홈.드롭다운열기();
      await verify('드롭다운에 [실시간 피드] 항목이 노출되지 않는다', await 홈.드롭다운항목보이나('실시간 피드', 3_000), false);
    });
  });
});
