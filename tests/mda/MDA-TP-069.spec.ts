import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 누르기, 서버, 앱로그비우기, 앱로그줄기다리기 } from './helpers/app.helper.js';
import { 글신고열기, 탭줄로돌아가기 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글올리기, 내글비우기 } from './helpers/mastodon-api.helper.js';
import { 누르고진행창글읽기 } from './helpers/signup.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 신고화면 } from './pages/report.page.js';

const UI_REPORT_007 = defineCase({
  tcId: 'MDA-UI-REPORT-007',
  name: '"신고 보내는 중..." 진행 표시가 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 사용자 공개 글 신고 4단계 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-069',
  name: '두 번째 사용자 글을 신고해 보내는 동안 진행 표시를 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_REPORT_007],
});

test(procedure, async ({ driver, params }) => {
  계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 신고 = new 신고화면(driver);
  const 둘째글 = 'QA MDA-TP-069 신고 대상';

  const 넷째단계로 = async (): Promise<void> => {
    if (await 신고.의견칸보이나(2_000)) return;
    await 탭줄로돌아가기(driver);
    await 글신고열기(driver, 둘째글);
    await 신고.이유누르기('스팸입니다');
    await 신고.다음누르기();
    await 신고.다음누르기();
  };

  await test.cleanup('두 번째 사용자가 올린 QA MDA-TP-069 글 삭제(보낸 신고는 서버에 남는다)', async () => {
    await 내글비우기(둘째, 'QA MDA-TP-069');
  });

  await test.step('홈 화면 진입', async () => {
    await 글올리기(둘째, 둘째글);
    await 홈에들어가기(driver);
    await verify('일반 회원 로그인 상태', await new 홈화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(UI_REPORT_007, async () => {
    await test.step('통신 연결 후 신고 4단계 [다음] 버튼 선택', async () => {
      await 넷째단계로();
      await verify('두 번째 사용자 공개 글 신고 4단계 화면', await 신고.의견칸보이나(), true, { blocker: true });
      await 앱로그비우기(driver);
      const 진행글 = await 누르고진행창글읽기(driver, async () => 누르기(driver, 신고화면.다음버튼));
      await verify('앱 로그에 신고 보내기 요청이 응답 200 으로 남는다', await 앱로그줄기다리기(driver, [`${서버}/api/v1/reports`, 'code=200']), true);
      if (진행글 === '') await verify.unread('"신고 보내는 중..." 진행 표시가 노출된다', '[다음] 버튼을 누른 직후 진행 창이 금방 닫혀 글을 못 읽었다');
      await verify('"신고 보내는 중..." 진행 표시가 노출된다', 진행글, '신고 보내는 중...');
      await verify('신고 진행 표시 문구 끝이 마침표 세 개다', 진행글.endsWith('...'), true);
    });
  });
});
