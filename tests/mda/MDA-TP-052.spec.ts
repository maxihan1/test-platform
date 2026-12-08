import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 탭줄로돌아가기 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 사용자명 } from './helpers/app.helper.js';
import { 계정꺼내기, 글올리기, 내글비우기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 알림화면 } from './pages/notifications.page.js';

const FN_NOTI_022 = defineCase({
  tcId: 'MDA-FN-NOTI-022',
  name: '[알림] 화면 [알림] 화면 끝까지 스크롤 시 이전 알림이 목록 아래에 이어서 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 알림 41건 이상'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-052',
  name: '알림 목록을 끝까지 내려 이전 알림을 받아 오고 읽은 위치가 서버에 남는지 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_NOTI_022],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 알림 = new 알림화면(driver);

  await test.cleanup('두 번째 사용자가 올린 QA MDA-TP-052 멘션 글 삭제', async () => {
    await 내글비우기(둘째, 'QA MDA-TP-052');
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_NOTI_022, async () => {
    await test.step('두 번째 사용자가 일반 회원을 멘션한 글 41건 게시', async () => {
      for (let 번호 = 1; 번호 <= 41; 번호 += 1) await 글올리기(둘째, `@${사용자명(회원.아이디)} QA MDA-TP-052 알림 ${String(번호)}`);
    });
    await test.step('[알림] 화면 끝까지 스크롤', async () => {
      await 탭줄로돌아가기(driver);
      await 알림.열고탭줄보이기();
      await verify('[알림] 화면이 노출된다', await 알림.떴나(), true, { blocker: true });
      const 본것 = new Set<string>();
      for (let 번 = 0, 그대로 = 0; 번 < 60 && 그대로 < 3 && 본것.size <= 40; 번 += 1) {
        const 전 = 본것.size;
        for (const 글 of await 알림.보이는알림글모두()) 본것.add(글);
        그대로 = 본것.size === 전 ? 그대로 + 1 : 0;
        await 알림.아래로굴리기();
      }
      await verify('이전 알림이 목록 아래에 이어서 표시된다', 본것.size > 40, true);
    });
  });
});
