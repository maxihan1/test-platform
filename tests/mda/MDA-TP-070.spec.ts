import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신고이유부제읽기 } from './helpers/poll.helper.js';
import { 글신고열기, 탭줄로돌아가기 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글올리기, 내글비우기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 신고화면 } from './pages/report.page.js';

const UI_REPORT_013 = defineCase({
  tcId: 'MDA-UI-REPORT-013',
  name: '[서버 규칙을 위반합니다] 이유가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자의 공개 글 1건; 서버 규칙 1개 이상; 신고 1단계 화면'],
  held: '보류 — 어드민 키 없음 — 서버 규칙을 1개 이상 만드는 길은 관리 API 뿐인데 대상 서버 줄에 어드민 키가 없다. 대상 서버는 규칙이 0개다',
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

const FN_REPORT_011 = defineCase({
  tcId: 'MDA-FN-REPORT-011',
  name: '[신고] 화면 규칙 1개 서버에서 신고 1단계 이유 목록 끝까지 스크롤 시 [서버 규칙을 위반합니다] 이유가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자의 공개 글 1건; 서버 규칙 1개'],
  techniques: ['경계값 분석'],
  held: '보류 — 어드민 키 없음 — 서버 규칙을 1개 이상 만드는 길은 관리 API 뿐인데 대상 서버 줄에 어드민 키가 없다. 대상 서버는 규칙이 0개다',
  params: z.object({}),
  expected: null,
});

const FN_REPORT_004 = defineCase({
  tcId: 'MDA-FN-REPORT-004',
  name: '[신고] 화면 [서버 규칙을 위반합니다] 선택 후 [다음] 버튼 선택 시 "어떤 규칙을 위반했나요?" 질문이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자의 공개 글 1건; 서버 규칙 1개 이상; 신고 1단계 화면'],
  held: '보류 — 어드민 키 없음 — 서버 규칙을 1개 이상 만드는 길은 관리 API 뿐인데 대상 서버 줄에 어드민 키가 없다. 대상 서버는 규칙이 0개다',
  params: z.object({}),
  expected: null,
});

const FN_REPORT_009 = defineCase({
  tcId: 'MDA-FN-REPORT-009',
  name: '[신고] 화면 규칙 하나 체크 후 신고 2단계 [다음] 버튼 선택 시 신고 3단계 글 선택 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자의 공개 글 1건; 서버 규칙 1개 이상; 신고 2단계 화면'],
  held: '보류 — 어드민 키 없음 — 서버 규칙을 1개 이상 만드는 길은 관리 API 뿐인데 대상 서버 줄에 어드민 키가 없다. 대상 서버는 규칙이 0개다',
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-070',
  name: '서버 규칙이 있는 서버에서 규칙 위반 이유로 신고해 규칙 고르기 단계를 거친다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_REPORT_013, FN_REPORT_011, FN_REPORT_004, FN_REPORT_009],
});

test(procedure, async ({ driver, params }) => {
  계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 신고 = new 신고화면(driver);
  const 둘째글 = 'QA MDA-TP-070 신고 대상';
  const 규칙 = '서버 규칙을 위반합니다';

  const 신고시작 = async (): Promise<void> => {
    await 탭줄로돌아가기(driver);
    await 글신고열기(driver, 둘째글);
  };

  await test.cleanup('두 번째 사용자가 올린 QA MDA-TP-070 글 삭제', async () => {
    await 내글비우기(둘째, 'QA MDA-TP-070');
  });

  await test.step('홈 화면 진입', async () => {
    await 글올리기(둘째, 둘째글);
    await 홈에들어가기(driver);
  });

  await test.case(UI_REPORT_013, async () => {
    await test.step('신고 1단계 이유 목록의 규칙 위반 항목까지 스크롤', async () => {
      await 신고시작();
      await verify('[신고] 화면이 노출된다', await 신고.떴나(), true, { blocker: true });
      const 보임 = await 신고.굴려서보이나(규칙);
      await verify('[서버 규칙을 위반합니다] 이유가 노출된다', 보임, true);
      const 부제 = 보임 ? await 신고이유부제읽기(driver, 규칙) : undefined;
      if (부제 === undefined) await verify.unread('"특정 규칙을 위반합니다" 부제가 노출된다', '[서버 규칙을 위반합니다] 줄 부제');
      else await verify('"특정 규칙을 위반합니다" 부제가 노출된다', 부제, '특정 규칙을 위반합니다');
    });
  });

  await test.case(FN_REPORT_011, async () => {
    await test.step('규칙 1개 서버에서 신고 1단계 이유 목록 끝까지 스크롤', async () => {
      await 신고시작();
      await verify('[신고] 화면이 노출된다', await 신고.떴나(), true, { blocker: true });
      await verify('[서버 규칙을 위반합니다] 이유가 노출된다', await 신고.굴려서보이나(규칙), true);
    });
  });

  await test.case(FN_REPORT_004, async () => {
    await test.step('[서버 규칙을 위반합니다] 선택 후 [다음] 버튼 선택', async () => {
      await 신고시작();
      await verify('[신고] 화면이 노출된다', await 신고.떴나(), true, { blocker: true });
      await 신고.이유누르기(규칙);
      await 신고.다음누르기();
      await verify('"어떤 규칙을 위반했나요?" 질문이 노출된다', await 신고.질문읽기(), '어떤 규칙을 위반했나요?');
      await verify('"해당하는 사항을 모두 선택하세요" 문구가 노출된다', (await 신고.목록글자들()).includes('해당하는 사항을 모두 선택하세요'), true);
    });
  });

  await test.case(FN_REPORT_009, async () => {
    await test.step('규칙 하나 체크 후 신고 2단계 [다음] 버튼 선택', async () => {
      await 신고시작();
      await 신고.이유누르기(규칙);
      await 신고.다음누르기();
      await verify('[신고] 화면이 노출된다', await 신고.질문읽기(), '어떤 규칙을 위반했나요?', { blocker: true });
      const 첫규칙 = (await 신고.줄제목들())[1] ?? '';
      await 신고.줄누르기(첫규칙);
      await 신고.다음누르기();
      await verify('신고 3단계 글 선택 화면으로 이동한다', await 신고.질문읽기(), '이 신고에 대해서 더 참고해야 할 게시물이 있나요?');
      await 탭줄로돌아가기(driver);
    });
  });
});
