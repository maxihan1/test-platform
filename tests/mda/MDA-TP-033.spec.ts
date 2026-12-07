import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 홈첫화면으로 } from './helpers/compose.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈화면 } from './pages/home.page.js';

const FN_NETERR_006 = defineCase({
  tcId: 'MDA-FN-NETERR-006',
  name: '[홈] 화면 암호 변경 뒤 홈 탭 아래로 당겨 새로고침 시 홈 타임라인이 표시된다',
  platforms: ['android'],
  precondition: ['일회용 · 암호 변경 계정 로그인 상태; [계정 설정] 화면에서 암호 변경을 마친 상태'],
  held: '보류 — 다른 앱 로그인 — 암호 변경은 Chrome 웹 화면에서 끝까지 해야 한다',
  params: z.object({
    loginId: z.string().describe('일회용 · 암호 변경 계정 아이디').optional().meta({ secret: true, account: '일회용 · 암호 변경' }),
    loginPassword: z.string().describe('일회용 · 암호 변경 계정 비밀번호').optional().meta({ secret: true, account: '일회용 · 암호 변경' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-033',
  name: '암호 변경 — 설정에서 암호를 바꾼 뒤 앱이 계속 서버와 통신하는지 본다',
  platforms: ['android'],
  precondition: ['일회용 · 암호 변경 계정 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  cases: [FN_NETERR_006],
});

test(procedure, async ({ driver }) => {
  const 홈 = new 홈화면(driver);

  await test.cleanup('치울 것 없음 — 바꾼 암호는 일회용 계정에 남는다', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_NETERR_006, async () => {
    await test.step('[계정 설정] 화면에서 암호 변경 마치기', async () => {
      await verify('[홈] 탭 화면이 노출된다', await 홈.떴나(), true, { blocker: true });
      await verify('[계정 설정] 화면에서 암호 변경을 마친다', '암호 변경은 Chrome 웹 화면에서 함', '암호 변경 완료');
    });
    await test.step('암호 변경 뒤 홈 탭 아래로 당겨 새로고침', async () => {
      await 홈첫화면으로(driver);
      await 홈.당겨서새로고침();
      await verify('홈 타임라인이 표시된다', (await 홈.보이는본문들()).length > 0, true);
      await verify('"액세스 토큰이 삭제되었습니다." 문구가 노출되지 않는다', (await 홈.오류문구읽기(5_000)).includes('액세스 토큰이 삭제되었습니다.'), false);
    });
  });
});
