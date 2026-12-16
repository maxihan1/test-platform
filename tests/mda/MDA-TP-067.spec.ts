import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 뒤로보냈다오기 } from '@platform/kit/parts';
import { z } from 'zod';

import { 사용자명 } from './helpers/app.helper.js';
import { 글신고열기, 탭줄로돌아가기 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글올리기, 내글비우기, 팔로우하기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 신고화면 } from './pages/report.page.js';
import { 글메뉴 } from './pages/status-menu.page.js';

const FN_REPORT_002 = defineCase({
  tcId: 'MDA-FN-REPORT-002',
  name: '[신고] 화면 의견 입력칸에 "QA 신고 의견" 입력 후 뒤로 가기 시 앞 신고 단계 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자 공개 글 신고 4단계 화면'],
  techniques: ['오류 추정'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

const FN_REPORT_003 = defineCase({
  tcId: 'MDA-FN-REPORT-003',
  name: '[신고] 화면 의견 입력칸에 "QA 신고 의견" 입력 후 앱을 5초 내렸다 올리기 시 의견 입력칸에 "QA 신고 의견"이 남아 있다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자 공개 글 신고 4단계 화면'],
  techniques: ['오류 추정'],
  params: z.object({}),
  expected: null,
});

const FN_REPORT_001 = defineCase({
  tcId: 'MDA-FN-REPORT-001',
  name: '[신고] 화면 신고 4단계 [다음] 버튼 빠르게 두 번 선택 시 [신고됨] 완료 화면이 1번만 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자 공개 글 신고 4단계 화면'],
  techniques: ['오류 추정'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-067',
  name: '신고 4단계에서 의견을 넣다가 뒤로 가고 앱을 내렸다 올린 뒤 다음 버튼을 두 번 선택한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_REPORT_002, FN_REPORT_003, FN_REPORT_001],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 신고 = new 신고화면(driver);
  const 둘째글 = 'QA MDA-TP-067 신고 대상';
  const 의견 = 'QA 신고 의견';
  const 셋째질문 = '이 신고에 대해서 더 참고해야 할 게시물이 있나요?';

  const 넷째단계로 = async (): Promise<void> => {
    await 탭줄로돌아가기(driver);
    await 글신고열기(driver, 둘째글);
    await 신고.이유누르기('스팸입니다');
    await 신고.다음누르기();
    await 신고.다음누르기();
  };

  await test.cleanup('두 번째 사용자가 올린 QA MDA-TP-067 글 삭제(보낸 신고는 서버에 남는다)', async () => {
    await 내글비우기(둘째, 'QA MDA-TP-067');
  });

  await test.step('일반 회원이 두 번째 사용자를 팔로우한 뒤 홈 화면 진입', async () => {
    await 팔로우하기(회원, 사용자명(둘째.아이디));
    await 글올리기(둘째, 둘째글);
    await 홈에들어가기(driver);
  });

  await test.case(FN_REPORT_002, async () => {
    await test.step('의견 입력칸에 "QA 신고 의견" 입력 후 뒤로 가기', async () => {
      await 넷째단계로();
      await verify('[신고] 화면이 노출된다', await 신고.의견칸보이나(), true, { blocker: true });
      await 신고.의견넣기(의견);
      await driver.back();
      const 확인창 = await new 글메뉴(driver).확인창떴나(3_000);
      if (확인창) await driver.back();
      await verify('앞 신고 단계 화면으로 이동한다', await 신고.질문읽기(), 셋째질문);
      await 신고.다음누르기();
      await verify('입력한 "QA 신고 의견"이 말없이 사라지지 않는다', 확인창 || (await 신고.의견읽기()) === 의견, true);
    });
  });

  await test.case(FN_REPORT_003, async () => {
    await test.step('의견 입력칸에 "QA 신고 의견" 입력 후 앱을 5초 내렸다 올리기', async () => {
      await 넷째단계로();
      await verify('[신고] 화면이 노출된다', await 신고.의견칸보이나(), true, { blocker: true });
      await 신고.의견넣기(의견);
      await 뒤로보냈다오기(driver, 5);
      await 신고.의견칸보이나();
      await verify('의견 입력칸에 "QA 신고 의견"이 남아 있다', await 신고.의견읽기(), 의견);
    });
  });

  await test.case(FN_REPORT_001, async () => {
    await test.step('신고 4단계 [다음] 버튼 빠르게 두 번 선택', async () => {
      await 넷째단계로();
      await verify('[신고] 화면이 노출된다', await 신고.의견칸보이나(), true, { blocker: true });
      await 신고.다음두번누르기();
      const 완료 = await 신고.굴려서보이나('신고됨');
      if (완료 && (await 신고.다음켜졌나())) await 신고.다음누르기();
      await verify('[신고됨] 완료 화면이 1번만 노출된다', 완료 && !(await 신고.굴려서보이나('신고됨', 1)), true);
      await 탭줄로돌아가기(driver);
    });
  });
});
