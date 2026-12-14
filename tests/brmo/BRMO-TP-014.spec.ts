import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 점검읽기 } from './helpers/entry.helper.js';
import { 로그인화면으로 } from './helpers/play.helper.js';
import { 계정꺼내기, 계정번호, 기준으로되돌리기, 제재걸기, 점검켜기 } from './helpers/game-state.helper.js';
import { 로그인화면 } from './pages/login.page.js';
import { 안내창 } from './pages/popup.page.js';

const 정지로그인 = defineCase({
  tcId: 'BRMO-FN-LOGIN-016',
  name: '두 번째 플레이어 계정 정지 상태에서 점검 켜짐 상태에서 두 번째 플레이어로 로그인 시 정지 안내로 "이용 정지 계정" 창이 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 계정 정지 상태'],
  params: z.object({
    player2Id: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    player2Password: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    점검문구: z.string().min(1).describe('운영툴에 적을 점검 안내 문구').default('[QA] 점검 안내 문구'),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-014',
  name: '두 번째 플레이어 계정 정지 상태에서 점검 켜짐 상태에서 두 번째 플레이어로 로그인',
  platforms: ['android'],
  precondition: [],
  cases: [정지로그인],
});

test(procedure, async ({ game, admin, params }) => {
  const 둘째 = 계정꺼내기(params.player2Id, params.player2Password, '두 번째 플레이어');

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 두 번째 플레이어 제재를 풀어 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [둘째]);
  });

  await test.step('로그인 화면 진입', async () => {
    await 로그인화면으로(game);
  });

  await test.case(정지로그인, async () => {
    await test.step('운영툴로 두 번째 플레이어 정지 후 점검 켜기', async () => {
      await 제재걸기(admin, 둘째.아이디, 'SUSPEND');
      await 점검켜기(admin, params.점검문구);
      await verify('점검이 켜진다', (await 점검읽기(admin)).enabled, true, { blocker: true });
      await verify('두 번째 플레이어 계정 정지 상태', (await 계정번호(admin, 둘째.아이디)).suspended, true, { blocker: true });
    });
    await test.step('점검 켜짐 상태에서 두 번째 플레이어로 로그인', async () => {
      await (await 로그인화면.열기(game)).시도하기(둘째.아이디, 둘째.비밀번호);
      await verify('정지 안내로 "이용 정지 계정" 창이 노출된다', await (await 안내창.뜰때까지(game)).제목(), '이용 정지 계정');
    });
  });
});
