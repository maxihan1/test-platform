import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 내글비우기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 밀며글자찾기, 첫글카드아래요소, 홈으로 } from './helpers/timeline.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 글상세화면 } from './pages/status-detail.page.js';

const UI_THREAD_016 = defineCase({
  tcId: 'MDA-UI-THREAD-016',
  name: '글 상세 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['홈 탭에 시드 daily_woo 글 표시 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-207',
  name: '홈 글을 눌러 상세를 열고 내 글 상세에서 새 답글을 당겨 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_THREAD_016],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 상세 = new 글상세화면(driver);

  await test.cleanup('일반 회원 · 두 번째 사용자가 올린 QA MDA-TP-207 글 삭제', async () => {
    await 내글비우기(둘째, 'QA MDA-TP-207');
    await 내글비우기(회원, 'QA MDA-TP-207');
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    await verify('일반 회원 로그인 상태', await new 홈화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(UI_THREAD_016, async () => {
    await test.step('홈 탭 글 카드 본문 선택', async () => {
      await 홈으로(driver);
      await verify('홈 탭에 시드 daily_woo 글 표시 상태', (await 밀며글자찾기(driver, ' · @daily_woo', 'list', 15)) !== undefined, true, { blocker: true });
      await (await 첫글카드아래요소(driver, ' · @daily_woo', 'text')).click();
      await verify('글 상세 화면으로 이동한다', await 상세.떴나(), true);
    });
  });
});
