import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 화면글자포함보이나 } from './helpers/onboarding.helper.js';
import { 홈으로 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈화면 } from './pages/home.page.js';

const FN_NETERR_009 = defineCase({
  tcId: 'MDA-FN-NETERR-009',
  name: '[홈] 화면 암호 변경 뒤 홈 탭 아래로 당겨 새로고침 시 홈 타임라인이 표시된다',
  platforms: ['android'],
  precondition: ['[계정 설정] 화면에서 암호 변경을 마친 상태'],
  held: '보류 — 준비 불가(앱에 없음): [계정 설정] 화면에서 암호 변경을 마친 상태 — 앱 [계정 설정] 화면에 암호 변경 항목이 없고 웹 설정 화면에서만 변경할 수 있다 (해 본 것: 20261210001603391-계정설정-항목-보기.json · [계정 설정] 화면 항목 보기 2번)',
  params: z.object({
    pwId: z.string().describe('일회용 · 암호 변경 계정 아이디').optional().meta({ secret: true, account: '일회용 · 암호 변경' }),
    pwPassword: z.string().describe('일회용 · 암호 변경 계정 비밀번호').optional().meta({ secret: true, account: '일회용 · 암호 변경' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-242',
  name: '암호를 바꾼 뒤 홈을 새로고침한다',
  platforms: ['android'],
  precondition: ['일회용 · 암호 변경 계정 로그인 상태'],
  launchIntent: 로그인된채켜기('pwId', 'pwPassword'),
  keepAppData: true,
  cases: [FN_NETERR_009],
});

test(procedure, async ({ driver, params }) => {
  계정꺼내기(params.pwId, params.pwPassword);
  const 홈 = new 홈화면(driver);

  await test.cleanup('치울 것 없음 — 앱에서 만드는 것이 없다', async () => undefined);

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    await verify('일회용 · 암호 변경 계정 로그인 상태', await 홈.떴나(), true, { blocker: true });
  });

  await test.case(FN_NETERR_009, async () => {
    await test.step('암호 변경 뒤 홈 탭 아래로 당겨 새로고침', async () => {
      await 홈으로(driver);
      await verify('[홈] 화면 [새 게시물] 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
      await 홈.당겨서새로고침();
      await verify('홈 타임라인이 표시된다', await 홈.떴나(), true);
      await verify('"액세스 토큰이 삭제되었습니다." 문구가 노출되지 않는다', await 화면글자포함보이나(driver, '액세스 토큰이 삭제되었습니다.', 5_000), false);
    });
  });
});
