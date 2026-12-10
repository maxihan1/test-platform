import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 사람최근글 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 글카드아래요소, 사람프로필로, 프로필글까지굴리기 } from './helpers/timeline.helper.js';
import { 글쓰기화면 } from './pages/compose.page.js';
import { 홈화면 } from './pages/home.page.js';
import { 프로필화면 } from './pages/profile.page.js';
import { 글메뉴 } from './pages/status-menu.page.js';

const FN_CARD_026 = defineCase({
  tcId: 'MDA-FN-CARD-026',
  name: '[프로필] 화면 시드 daily_woo 90일 넘은 글의 [답장] 버튼 선택 시 "이 게시물은 n달 전" 시트가 노출된다',
  platforms: ['android'],
  precondition: ['시드 daily_woo 의 90일 넘은 글'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    오래된글: z.string().min(1).describe('시드 daily_woo 의 90일 넘은 글 본문 일부').default('오래된 걷기 기록'),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-206',
  name: '오래된 글에 답장을 눌러 안내 시트를 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_CARD_026],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 프로필 = new 프로필화면(driver);
  const 메뉴 = new 글메뉴(driver);
  const 글쓰기 = new 글쓰기화면(driver);

  await test.cleanup('치울 것 없음 — 시트는 [다시 알리지 않습니다]를 누르지 않고 닫는다', async () => undefined);

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    await verify('일반 회원 로그인 상태', await new 홈화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(FN_CARD_026, async ({ params: 입력 }) => {
    await test.step('시드 daily_woo 90일 넘은 글의 [답장] 버튼 선택', async () => {
      const 오래된글들 = ((await 사람최근글(회원, 'daily_woo')) as { content?: string; created_at?: string }[]).filter(
        (g) => (g.content ?? '').includes(입력.오래된글) && Date.now() - Date.parse(g.created_at ?? '') > 90 * 24 * 60 * 60 * 1000,
      );
      await verify('시드 daily_woo 의 90일 넘은 글', 오래된글들.length > 0, true, { blocker: true });
      await 사람프로필로(driver, 'daily_woo');
      await verify('[프로필] 화면에 daily_woo 90일 넘은 글이 표시된다', (await 프로필.떴나()) && (await 프로필글까지굴리기(driver, 입력.오래된글, 40_000)), true, { blocker: true });
      await (await 글카드아래요소(driver, 입력.오래된글, 'reply_btn')).click();
      await verify('"이 게시물은 n달 전" 시트가 노출된다', /이 게시물은 \d+\s?달 전/.test(await 메뉴.시트제목읽기()), true);
      await verify('시트에 [알겠습니다] 버튼이 노출된다', await 메뉴.답장사전시트확인글읽기(), '알겠습니다');
      await verify('시트에 [다시 알리지 않습니다] 버튼이 노출된다', await 메뉴.답장사전시트다시안함글읽기(), '다시 알리지 않습니다');
      await driver.back();
      if (await 글쓰기.떴나(3_000)) await 글쓰기.뒤로가기();
      if (await 글쓰기.창떴나(3_000)) await 글쓰기.창버튼누르기('삭제');
    });
  });
});
