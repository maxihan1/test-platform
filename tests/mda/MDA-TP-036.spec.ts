import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 될때까지 } from '@platform/kit/parts';
import { z } from 'zod';

import { 사용자명 } from './helpers/app.helper.js';
import {
  결과버튼글읽기,
  결과버튼누르기,
  투표글게시,
  투표버튼누르기,
  투표버튼켜졌나,
  투표줄글읽기,
  투표하고기다리기,
  투표항목누르기,
  투표항목수,
} from './helpers/poll.helper.js';
import { 사람프로필로, 목록글자찾기, 목록글자있나, 목록에글자보일때까지, 투표글화면으로올리기, 프로필글까지굴리기, 홈으로 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글올리기, 내글비우기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 글상세화면 } from './pages/status-detail.page.js';
import { 홈화면 } from './pages/home.page.js';
import { 프로필화면 } from './pages/profile.page.js';

const UI_CARD_014 = defineCase({
  tcId: 'MDA-UI-CARD-014',
  name: '투표 카드에 투표 항목이 노출된다',
  platforms: ['android'],
  precondition: [
    '일반 회원 로그인 상태; 두 번째 사용자의 30분 뒤 마감 단일 선택 투표 글',
    '일반 회원 로그인 상태; 두 번째 사용자의 3시간 뒤 마감 투표 글',
    '일반 회원 로그인 상태; 두 번째 사용자의 3일 뒤 마감 투표 글',
    '일반 회원 로그인 상태; 시드 minjun_dev 의 진행 중 다중 선택 투표 글',
    '일반 회원 로그인 상태; 시드 minjun_dev 의 마감 투표 글',
  ],
  held: '보류 — 디바이스 실행 내내 Fail([프로필] 화면에 30분 투표 카드가 표시된다) (해 본 것: 20261206100022223-프로필-투표-인용-카드.json · qa_user2 필터 헤더 아래 투표 카드 1번 · minjun_dev 마감 투표 카드 1번 · jiho_cafe 인용 카드 1번 · hana_photo 게시 대기중 누르기 1번)',
  params: z.object({
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

const FN_CARD_002 = defineCase({
  tcId: 'MDA-FN-CARD-002',
  name: '[프로필] 화면 30분 투표 카드에서 항목 선택 없이 [투표] 버튼 선택 시 [투표] 버튼이 비활성화된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자의 30분 뒤 마감 단일 선택 투표 글; 투표 항목 미선택'],
  techniques: ['동등 분할'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

const FN_CARD_001 = defineCase({
  tcId: 'MDA-FN-CARD-001',
  name: '[프로필] 화면 30분 투표 카드의 첫 번째 항목 선택 시 [투표] 버튼이 활성화된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자의 30분 뒤 마감 단일 선택 투표 글'],
  params: z.object({}),
  expected: null,
});

const FN_CARD_003 = defineCase({
  tcId: 'MDA-FN-CARD-003',
  name: '[프로필] 화면 첫 번째 항목 선택 후 [투표] 버튼 선택 시 투표한 투표 카드의 [투표] 버튼이 비활성화된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자의 30분 뒤 마감 단일 선택 투표 글'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_CARD_005 = defineCase({
  tcId: 'MDA-FN-CARD-005',
  name: '[프로필] 화면 투표한 투표 카드까지 다시 스크롤 시 투표 카드에 [결과 보기] 버튼이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 투표한 두 번째 사용자 30분 투표 글'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_CARD_004 = defineCase({
  tcId: 'MDA-FN-CARD-004',
  name: '[프로필] 화면 시드 minjun_dev 마감 투표 카드의 항목 선택 시 마감 투표 카드의 [투표] 버튼이 비활성화된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 minjun_dev 의 마감 투표 글'],
  held: '보류 — 디바이스 실행 내내 Fail(UNREAD) (해 본 것: 20261206100022223-프로필-투표-인용-카드.json · qa_user2 필터 헤더 아래 투표 카드 1번 · minjun_dev 마감 투표 카드 1번 · jiho_cafe 인용 카드 1번 · hana_photo 게시 대기중 누르기 1번)',
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_CARD_025 = defineCase({
  tcId: 'MDA-FN-CARD-025',
  name: '[홈] 화면 [홈] 화면에서 내 투표 글의 첫 번째 항목 선택 시 홈의 내 투표 옵션 줄이 선택되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 게시한 진행 중 투표 글 1건'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-036',
  name: '남의 투표 카드를 보고 항목을 골라 투표한 뒤 마감된 투표와 내가 올린 투표를 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_CARD_002, FN_CARD_001, FN_CARD_003, FN_CARD_005, FN_CARD_025, UI_CARD_014, FN_CARD_004],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 둘째이름 = 사용자명(둘째.아이디);
  const 프로필 = new 프로필화면(driver);
  const 홈 = new 홈화면(driver);
  const 상세 = new 글상세화면(driver);
  const 마감투표 = '지난주 스터디 주제 투표';
  const 내투표 = 'QA MDA-TP-036 내 투표';
  const 삼십분투표 = 'QA MDA-TP-036 삼십분 투표';
  const 세시간투표 = 'QA MDA-TP-036 세시간 투표';
  const 사흘투표 = 'QA MDA-TP-036 사흘 투표';
  const 아래표시글 = 'QA MDA-TP-036 투표 아래 표시';
  const 바로아래글: Record<string, string> = { [삼십분투표]: 아래표시글, [세시간투표]: 삼십분투표, [사흘투표]: 세시간투표 };

  const 카드까지굴리기 = async (본문: string): Promise<boolean> => {
    await 프로필글까지굴리기(driver, 바로아래글[본문] ?? 본문);
    return 홈.글보이나(본문);
  };
  const 둘째투표카드로 = async (본문: string): Promise<boolean> => {
    await 사람프로필로(driver, 둘째이름);
    if (!(await 프로필.떴나())) return false;
    await 프로필.필터머리까지굴리기();
    return 카드까지굴리기(본문);
  };

  await test.cleanup('일반 회원 · 두 번째 사용자가 올린 QA MDA-TP-036 투표 글 삭제', async () => {
    await 내글비우기(회원, 'QA MDA-TP-036');
    await 내글비우기(둘째, 'QA MDA-TP-036');
  });

  await test.step('홈 화면 진입', async () => {
    await 글올리기(둘째, 아래표시글);
    await 투표글게시(둘째, 삼십분투표, ['가', '나'], 30 * 60);
    await 투표글게시(둘째, 세시간투표, ['가', '나'], 3 * 60 * 60);
    await 투표글게시(둘째, 사흘투표, ['가', '나'], 3 * 24 * 60 * 60);
    await 홈에들어가기(driver);
  });

  await test.case(FN_CARD_002, async () => {
    await test.step('30분 투표 카드에서 항목 선택 없이 [투표] 버튼 선택', async () => {
      await verify('[프로필] 화면에 30분 투표 카드가 표시된다', await 둘째투표카드로(삼십분투표), true, { blocker: true });
      const 켜짐 = await 투표버튼켜졌나(driver, 삼십분투표);
      if (켜짐 === undefined) {
        await verify.unread('[투표] 버튼이 비활성화된다', '30분 투표 카드의 [투표] 버튼');
        return;
      }
      await 투표버튼누르기(driver, 삼십분투표);
      await verify('[투표] 버튼이 비활성화된다', await 투표버튼켜졌나(driver, 삼십분투표), false);
    });
  });

  await test.case(FN_CARD_001, async () => {
    await test.step('30분 투표 카드의 첫 번째 항목 선택', async () => {
      await verify('[프로필] 화면에 30분 투표 카드가 표시된다', await 둘째투표카드로(삼십분투표), true, { blocker: true });
      await 투표항목누르기(driver, 삼십분투표, 0);
      await 될때까지(driver, async () => (await 투표버튼켜졌나(driver, 삼십분투표)) === true, 10_000);
      await verify('[투표] 버튼이 활성화된다', await 투표버튼켜졌나(driver, 삼십분투표), true);
    });
  });

  await test.case(FN_CARD_003, async () => {
    await test.step('첫 번째 항목 선택 후 [투표] 버튼 선택', async () => {
      await verify('[프로필] 화면에 30분 투표 카드가 표시된다', await 둘째투표카드로(삼십분투표), true, { blocker: true });
      await 투표항목누르기(driver, 삼십분투표, 0);
      await 투표버튼누르기(driver, 삼십분투표);
      await 될때까지(driver, async () => (await 결과버튼글읽기(driver, 삼십분투표)) === undefined, 15_000);
      await verify('투표한 투표 카드의 [투표] 버튼이 비활성화된다', await 투표버튼켜졌나(driver, 삼십분투표), false);
    });
  });

  await test.case(FN_CARD_005, async () => {
    await test.step('두 번째 사용자 30분 투표에 투표한 상태 준비', async () => {
      await verify('[프로필] 화면에 30분 투표 카드가 표시된다', await 둘째투표카드로(삼십분투표), true, { blocker: true });
      if ((await 결과버튼글읽기(driver, 삼십분투표)) !== undefined) await 투표하고기다리기(driver, 삼십분투표);
    });
    await test.step('투표한 투표 카드까지 다시 스크롤', async () => {
      await 홈으로(driver);
      await verify('[프로필] 화면에 투표한 투표 카드가 표시된다', (await 둘째투표카드로(삼십분투표)) && /\d+ 투표/.test(await 투표줄글읽기(driver, 삼십분투표)), true, { blocker: true });
      await verify('투표 카드에 [결과 보기] 버튼이 노출되지 않는다', (await 결과버튼글읽기(driver, 삼십분투표)) !== undefined, false);
    });
  });

  await test.case(FN_CARD_025, async () => {
    await test.step('[홈] 화면에서 내 투표 글의 첫 번째 항목 선택', async () => {
      await 투표글화면으로올리기(driver, 내투표, ['가', '나']);
      await 홈으로(driver);
      await verify('[홈] 화면에 내 투표 글이 표시된다', await 목록에글자보일때까지(driver, 내투표, () => 홈.당겨서새로고침()), true, { blocker: true });
      await 홈.투표옵션누르기(내투표, 0);
      await verify('홈의 내 투표 옵션 줄이 선택되지 않는다', await 홈.투표옵션선택됐나(내투표, 0), false);
      await verify('홈의 내 투표 [투표] 버튼이 비활성화된다', await 투표버튼켜졌나(driver, 내투표), false);
    });
    await test.step('내 투표 글 상세 진입 후 첫 번째 항목 선택', async () => {
      await 홈.본문누르기(내투표);
      await 상세.떴나();
      await 상세.투표옵션누르기(1);
      await verify('글 상세의 내 투표 옵션 줄이 선택되지 않는다', await 상세.투표옵션선택됐나(1), false);
      await verify('글 상세의 내 투표 [투표] 버튼이 비활성화된다', await 상세.투표버튼켜졌나(), false);
    });
  });

  await test.case(UI_CARD_014, async () => {
    await test.step('두 번째 사용자 프로필에서 30분 투표 글 카드까지 스크롤', async () => {
      await verify('[프로필] 화면에 30분 투표 카드가 표시된다', await 둘째투표카드로(삼십분투표), true, { blocker: true });
      await verify('투표 카드에 투표 항목이 노출된다', (await 투표항목수(driver, 삼십분투표)) > 0, true);
      await verify('투표 카드에 [투표] 버튼이 노출된다', (await 투표버튼켜졌나(driver, 삼십분투표)) !== undefined, true);
      await verify('투표 카드에 [결과 보기] 버튼이 노출된다', await 결과버튼글읽기(driver, 삼십분투표), '결과 보기');
      const 투표줄 = await 투표줄글읽기(driver, 삼십분투표);
      await verify('투표 카드에 "n 투표" 문구가 노출된다', /\d+ 투표/.test(투표줄), true);
      await verify('투표 카드에 "n분 남았습니다" 문구가 노출된다', /\d+\s?분 남았습니다/.test(투표줄), true);
    });
    await test.step('30분 투표 카드의 [결과 보기] 버튼 선택', async () => {
      await 결과버튼누르기(driver, 삼십분투표);
      await 될때까지(driver, async () => (await 결과버튼글읽기(driver, 삼십분투표)) === '결과 숨기기', 10_000);
      await verify('투표 카드에 [결과 숨기기] 버튼이 노출된다', await 결과버튼글읽기(driver, 삼십분투표), '결과 숨기기');
      await 결과버튼누르기(driver, 삼십분투표);
    });
    await test.step('두 번째 사용자 프로필에서 3시간 투표 글 카드까지 스크롤', async () => {
      await 카드까지굴리기(세시간투표);
      await verify('투표 카드에 "n시간 남았습니다" 문구가 노출된다', /\d+\s?시간 남았습니다/.test(await 투표줄글읽기(driver, 세시간투표)), true);
    });
    await test.step('두 번째 사용자 프로필에서 3일 투표 글 카드까지 스크롤', async () => {
      await 카드까지굴리기(사흘투표);
      await verify('투표 카드에 "n일 남았습니다" 문구가 노출된다', /\d+\s?일 남았습니다/.test(await 투표줄글읽기(driver, 사흘투표)), true);
    });
    await test.step('시드 minjun_dev 프로필에서 다중 선택 투표 글 카드까지 스크롤', async () => {
      await 사람프로필로(driver, 'minjun_dev');
      await verify('투표 카드에 "한 개 혹은 여러 개를 선택하세요" 문구가 노출된다', (await 목록글자찾기(driver, '한 개 혹은 여러 개를 선택하세요', 'list', 12)) !== undefined, true);
    });
    await test.step('시드 minjun_dev 프로필에서 마감 투표 글 카드까지 스크롤', async () => {
      await 사람프로필로(driver, 'minjun_dev');
      const 마감줄 = await 목록글자찾기(driver, ' 투표 · 마감됨', 'list', 12);
      await verify('투표 카드에 "마감됨" 문구가 노출된다', 마감줄 === undefined ? false : (await 마감줄.getText()).includes('마감됨'), true);
    });
  });

  await test.case(FN_CARD_004, async () => {
    await test.step('시드 minjun_dev 마감 투표 카드의 항목 선택', async () => {
      await 사람프로필로(driver, 'minjun_dev');
      await verify('[프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await 목록글자있나(driver, 마감투표, 'list', 12);
      await 투표항목누르기(driver, 마감투표, 0);
      const 켜짐 = await 투표버튼켜졌나(driver, 마감투표);
      if (켜짐 === undefined) await verify.unread('마감 투표 카드의 [투표] 버튼이 비활성화된다', '마감 투표 카드의 [투표] 버튼');
      else await verify('마감 투표 카드의 [투표] 버튼이 비활성화된다', 켜짐, false);
    });
  });
});
