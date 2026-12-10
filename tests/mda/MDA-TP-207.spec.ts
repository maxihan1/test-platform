import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 뜰때까지, 움직이는화면에서 } from '@platform/kit/parts';
import { z } from 'zod';

import { 목록안글자, 사용자명 } from './helpers/app.helper.js';
import { 내글상세열기, 목록에글자포함보이나 } from './helpers/compose.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글올리기, 내글비우기, 사람최근글 } from './helpers/mastodon-api.helper.js';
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

const FN_THREAD_013 = defineCase({
  tcId: 'MDA-FN-THREAD-013',
  name: '[글 상세] 화면 글 상세 화면 아래로 당겨 새로고침 시 "More replies found" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 글 1건 상세 화면', '상세 화면을 연 뒤 두 번째 사용자가 단 답글 1건'],
  held: '보류 — 같은 서버 계정의 새 답글은 당겨서 새로고침하면 "More replies found" 없이 바로 스레드에 들어가고, 다른 서버 답글을 만들 계정이 없다',
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-207',
  name: '홈 글을 눌러 상세를 열고 내 글 상세에서 새 답글을 당겨 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_THREAD_016, FN_THREAD_013],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 상세 = new 글상세화면(driver);
  const 내글 = 'QA MDA-TP-207 상세';
  const 답글 = 'QA MDA-TP-207 새 답글';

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

  await test.case(FN_THREAD_013, async () => {
    await test.step('내 글 상세 화면을 연 뒤 두 번째 사용자가 답글 게시', async () => {
      const 번호 = await 글올리기(회원, 내글);
      await 내글상세열기(driver, 내글);
      await verify('일반 회원 글 1건 상세 화면', await 목록에글자포함보이나(driver, 내글), true, { blocker: true });
      await 글올리기(둘째, 답글, { 답글대상: 번호 });
      const 답글들 = (await 사람최근글(회원, 사용자명(둘째.아이디))) as { content?: string; in_reply_to_id?: string | null }[];
      await verify('상세 화면을 연 뒤 두 번째 사용자가 단 답글 1건', 답글들.filter((g) => (g.content ?? '').includes(답글) && g.in_reply_to_id === 번호).length, 1, { blocker: true });
      await verify('[글 상세] 화면에 새로 단 답글이 아직 표시되지 않는다', await 목록에글자포함보이나(driver, 답글, 2_000), false, { blocker: true });
    });
    await test.step('글 상세 화면 아래로 당겨 새로고침', async () => {
      const 떴나 = await 움직이는화면에서(driver, async () => {
        await 상세.당겨새로고침();
        return 목록에글자포함보이나(driver, 'More replies found', 15_000);
      });
      await verify('"More replies found" 문구가 노출된다', 떴나, true);
      await verify('[표시] 버튼이 노출된다', await 뜰때까지(driver, 목록안글자('표시'), 5_000), true);
    });
  });
});
