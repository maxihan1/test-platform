import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 화면글자포함보이나 } from './helpers/onboarding.helper.js';
import { 홈으로 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈화면 } from './pages/home.page.js';

const FN_NETERR_008 = defineCase({
  tcId: 'MDA-FN-NETERR-008',
  name: '[홈] 화면 토큰 폐기 뒤 홈 탭 아래로 당겨 새로고침 시 "액세스 토큰이 삭제되었습니다." 문구가 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 사용자 로그인 상태; 관리자가 두 번째 사용자 암호를 초기화한 상태'],
  techniques: ['동등 분할'],
  held: '보류 — 준비 불가(환경 한계): 관리자가 두 번째 사용자 암호를 초기화한 상태 — 웹 관리 화면에만 있다 (해 본 것: 20261208013149844-계정설정-프라이버시-팔로워승인.json · [계정 설정] 화면을 열어 계정 항목 보기 1번)',
  params: z.object({
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-241',
  name: '두 번째 사용자로 운영자가 토큰을 폐기한 뒤 홈을 새로고침한다',
  platforms: ['android'],
  precondition: ['두 번째 사용자 로그인 상태'],
  launchIntent: 로그인된채켜기('user2Id', 'user2Password'),
  keepAppData: true,
  cases: [FN_NETERR_008],
});

test(procedure, async ({ driver, params }) => {
  계정꺼내기(params.user2Id, params.user2Password);
  const 홈 = new 홈화면(driver);

  await test.cleanup('치울 것 없음 — 앱에서 만드는 것이 없다', async () => undefined);

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_NETERR_008, async () => {
    await test.step('토큰 폐기 뒤 홈 탭 아래로 당겨 새로고침', async () => {
      await 홈으로(driver);
      await verify('[홈] 화면 [새 게시물] 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
      await 홈.당겨서새로고침();
      await verify('"액세스 토큰이 삭제되었습니다." 문구가 노출된다', await 화면글자포함보이나(driver, '액세스 토큰이 삭제되었습니다.', 15_000), true);
    });
  });
});
