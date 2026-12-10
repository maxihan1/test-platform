import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 폰상태에서 } from '@platform/kit/parts';
import { z } from 'zod';

import { 글신고열기, 탭줄로돌아가기 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 사용자명 } from './helpers/app.helper.js';
import { 계정꺼내기, 글올리기, 내글비우기, 팔로우하기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 신고화면 } from './pages/report.page.js';

const FN_REPORT_024 = defineCase({
  tcId: 'MDA-FN-REPORT-024',
  name: '[신고] 화면 통신 끊긴 상태에서 신고 4단계 [다음] 버튼 선택 시 오류 토스트가 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 사용자 공개 글 신고 4단계 화면'],
  techniques: ['동등 분할'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-227',
  name: '신고 — 통신을 끊고 4단계 다음 버튼을 누른다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_REPORT_024],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 신고 = new 신고화면(driver);
  const 둘째글 = 'QA MDA-TP-227 신고 대상';
  const 앱로그비우기 = async (): Promise<void> => {
    await driver.getLogs('logcat');
  };
  const 앱로그에있나 = async (조각: string): Promise<boolean> => (await driver.getLogs('logcat')).some((줄) => JSON.stringify(줄).includes(조각));

  await test.cleanup('두 번째 사용자가 올린 QA MDA-TP-227 글 삭제(끊긴 채 보낸 신고는 서버에 닿지 않는다)', async () => {
    await 내글비우기(둘째, 'QA MDA-TP-227');
  });

  await test.step('홈 화면 진입', async () => {
    await 팔로우하기(회원, 사용자명(둘째.아이디));
    await 글올리기(둘째, 둘째글);
    await 홈에들어가기(driver);
    await verify('일반 회원 로그인 상태', await new 홈화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(FN_REPORT_024, async () => {
    await test.step('통신 끊긴 상태에서 신고 4단계 [다음] 버튼 선택', async () => {
      await 탭줄로돌아가기(driver);
      await 글신고열기(driver, 둘째글);
      await 신고.이유누르기('스팸입니다');
      await 신고.다음누르기();
      await 신고.다음누르기();
      await verify('두 번째 사용자 공개 글 신고 4단계 화면', await 신고.의견칸보이나(), true, { blocker: true });
      await 폰상태에서(driver, { 네트워크: '끊김' }, async () => {
        await 앱로그비우기();
        const 토스트 = await 신고.다음누르고토스트읽기();
        await verify('앱 로그에 신고 보내기 요청이 남는다', await 앱로그에있나('/api/v1/reports'), true);
        if (토스트 === '') await verify.unread('오류 토스트가 노출된다', '[다음] 선택 직후 오류 토스트가 금방 사라짐');
        else await verify('오류 토스트가 노출된다', 토스트 !== '', true);
      });
      await 탭줄로돌아가기(driver);
    });
  });
});
