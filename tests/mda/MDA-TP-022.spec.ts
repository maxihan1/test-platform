import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정줄, 사용자명 } from './helpers/app.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 확인창글보이나, 확인창취소누르기 } from './helpers/profile.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 공유받기화면 } from './pages/share-receive.page.js';

const FN_SHARE_003 = defineCase({
  tcId: 'MDA-FN-SHARE-003',
  name: '[공유] 화면 두 계정 로그인 상태에서 딥링크 mastodon://share?text=QA두계정 진입 시 "계정 선택" 창이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자 계정 추가 로그인 상태', '일반 회원 로그인 상태; 두 번째 사용자 계정 추가 로그인 상태; [계정 선택] 창'],
  held: '보류 — 다른 앱 로그인 — 두 번째 계정을 앱에 더하려면 Chrome 웹 로그인을 끝까지 해야 한다',
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-022',
  name: '공유받기 — 계정 둘이 로그인된 앱으로 공유받아 계정 선택 창을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_SHARE_003],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 두번째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 홈 = new 홈화면(driver);
  const 공유 = new 공유받기화면(driver);

  await test.cleanup('치울 것 없음 — 글을 게시하지 않는다', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_SHARE_003, async () => {
    await test.step('두 계정 로그인 상태에서 딥링크 mastodon://share?text=QA두계정 진입', async () => {
      await verify('[홈] 탭 화면이 노출된다', await 홈.떴나(), true, { blocker: true });
      await 공유.딥링크로열기('mastodon://share?text=QA두계정');
      await verify('"계정 선택" 창이 노출된다', await 확인창글보이나(driver, '계정 선택', 15_000), true);
      await verify('창에 "@qa_user1@mastodon.maxihan.com" 줄이 표시된다', await 확인창글보이나(driver, 계정줄(회원.아이디)), true);
      await verify('창에 두 번째 사용자 "@이름@mastodon.maxihan.com" 줄이 표시된다', await 확인창글보이나(driver, 계정줄(사용자명(두번째.아이디))), true);
    });
    await test.step('[계정 선택] 창 [취소] 선택', async () => {
      await verify('[계정 선택] 창이 노출된다', await 확인창글보이나(driver, '계정 선택'), true);
      await 확인창취소누르기(driver);
      await verify('공유 화면이 닫힌다', await 공유.닫혔나(), true);
    });
  });
});
