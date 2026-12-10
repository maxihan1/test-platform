import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 화면글자포함보이나 } from './helpers/onboarding.helper.js';
import { 글신고열기, 탭줄로돌아가기 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 사용자명 } from './helpers/app.helper.js';
import { 계정꺼내기, 글올리기, 내글비우기, 사람최근글 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 신고화면 } from './pages/report.page.js';

const UI_REPORT_019 = defineCase({
  tcId: 'MDA-UI-REPORT-019',
  name: '[서버 규칙을 위반합니다] 이유가 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 사용자의 공개 글 1건', '서버 규칙 1개 이상', '신고 1단계 화면'],
  held: '보류 — 준비 불가(환경 한계): 서버 규칙 1개 이상 — 서버 규칙은 0건이고 만들기는 웹 관리 화면에만 있다 (해 본 것: 20261208013256722-신고-1단계-규칙위반-이유-3.json · 두 번째 사용자 계정 신고 1단계 이유 목록 보기 1번)',
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

const FN_REPORT_018 = defineCase({
  tcId: 'MDA-FN-REPORT-018',
  name: '[신고] 화면 [서버 규칙을 위반합니다] 선택 후 [다음] 버튼 선택 시 "어떤 규칙을 위반했나요?" 질문이 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 사용자의 공개 글 1건', '서버 규칙 1개 이상', '신고 1단계 화면'],
  held: '보류 — 준비 불가(환경 한계): 서버 규칙 1개 이상 — 서버 규칙은 0건이고 만들기는 웹 관리 화면에만 있다 (해 본 것: 20261208013256722-신고-1단계-규칙위반-이유-3.json · 두 번째 사용자 계정 신고 1단계 이유 목록 보기 1번)',
  params: z.object({}),
  expected: null,
});

const FN_REPORT_019 = defineCase({
  tcId: 'MDA-FN-REPORT-019',
  name: '[신고] 화면 규칙 하나 체크 후 신고 2단계 [다음] 버튼 선택 시 신고 3단계 글 선택 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['두 번째 사용자의 공개 글 1건', '서버 규칙 1개 이상', '신고 2단계 화면'],
  held: '보류 — 준비 불가(환경 한계): 서버 규칙 1개 이상 — 서버 규칙은 0건이고 만들기는 웹 관리 화면에만 있다 (해 본 것: 20261208013256722-신고-1단계-규칙위반-이유-3.json · 두 번째 사용자 계정 신고 1단계 이유 목록 보기 1번)',
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-224',
  name: '신고 — 규칙 위반 이유를 골라 규칙 단계와 글 선택으로 간다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_REPORT_019, FN_REPORT_018, FN_REPORT_019],
});

test(procedure, async ({ driver, params }) => {
  계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 신고 = new 신고화면(driver);
  const 둘째글 = 'QA MDA-TP-224 신고 대상';
  const 규칙이유 = '서버 규칙을 위반합니다';
  const 셋째질문 = '이 신고에 대해서 더 참고해야 할 게시물이 있나요?';

  const 둘째글수 = async (): Promise<number> => (await 사람최근글(둘째, 사용자명(둘째.아이디))).filter((g) => (g.content ?? '').includes(둘째글)).length;
  const 첫단계로 = async (): Promise<void> => {
    await 탭줄로돌아가기(driver);
    await 글신고열기(driver, 둘째글);
  };
  const 둘째단계로 = async (): Promise<void> => {
    await 첫단계로();
    await 신고.이유누르기(규칙이유);
    await 신고.다음누르기();
  };

  await test.cleanup('두 번째 사용자가 올린 QA MDA-TP-224 글 삭제(보낸 신고는 없다)', async () => {
    await 내글비우기(둘째, 'QA MDA-TP-224');
  });

  await test.step('홈 화면 진입', async () => {
    await 글올리기(둘째, 둘째글);
    await 홈에들어가기(driver);
    await verify('일반 회원 로그인 상태', await new 홈화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(UI_REPORT_019, async () => {
    await test.step('신고 1단계 이유 목록의 규칙 위반 항목까지 스크롤', async () => {
      await 첫단계로();
      await verify('두 번째 사용자의 공개 글 1건', await 둘째글수(), 1, { blocker: true });
      await verify('신고 1단계 화면', await 신고.떴나(), true, { blocker: true });
      await verify('[서버 규칙을 위반합니다] 이유가 노출된다', await 신고.굴려서보이나(규칙이유), true);
      await verify('"특정 규칙을 위반합니다" 부제가 노출된다', await 신고.줄부제읽기(규칙이유), '특정 규칙을 위반합니다');
    });
  });

  await test.case(FN_REPORT_018, async () => {
    await test.step('[서버 규칙을 위반합니다] 선택 후 [다음] 버튼 선택', async () => {
      await 첫단계로();
      await verify('두 번째 사용자의 공개 글 1건', await 둘째글수(), 1, { blocker: true });
      await verify('신고 1단계 화면', await 신고.떴나(), true, { blocker: true });
      await 신고.이유누르기(규칙이유);
      await 신고.다음누르기();
      await verify('"어떤 규칙을 위반했나요?" 질문이 노출된다', await 신고.질문읽기(), '어떤 규칙을 위반했나요?');
      await verify('"해당하는 사항을 모두 선택하세요" 문구가 노출된다', await 화면글자포함보이나(driver, '해당하는 사항을 모두 선택하세요'), true);
    });
  });

  await test.case(FN_REPORT_019, async () => {
    await test.step('규칙 하나 체크 후 신고 2단계 [다음] 버튼 선택', async () => {
      await 둘째단계로();
      await verify('두 번째 사용자의 공개 글 1건', await 둘째글수(), 1, { blocker: true });
      await verify('신고 2단계 화면', await 신고.질문읽기(), '어떤 규칙을 위반했나요?', { blocker: true });
      const 규칙들 = (await 신고.줄제목들()).filter((글) => 글 !== '어떤 규칙을 위반했나요?');
      await 신고.줄누르기(규칙들[0] ?? '');
      await 신고.다음누르기();
      await verify('신고 3단계 글 선택 화면으로 이동한다', await 신고.질문읽기(), 셋째질문);
    });
  });
});
