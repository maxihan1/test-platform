import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정꺼내기, 기준으로되돌리기, 봇기록, 봇시키기, 접속읽기 } from './helpers/game-state.helper.js';
import { 봇새줄, 봇줄글, 봇켜두기 } from './helpers/social.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';

const 물약장착 = defineCase({
  tcId: 'BRMO-FN-EQUIP-003',
  name: '봇으로 "체력 물약" 장착 요청 시 봇 기록에 "장착할 수 없는 아이템입니다" 오류 알림이 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 접속 상태'],
  techniques: ['동등 분할'],
  elements: ['item:체력 물약'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    player2Id: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    player2Password: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
  }),
  expected: null,
});

const 조약돌장착 = defineCase({
  tcId: 'BRMO-FN-EQUIP-004',
  name: '봇으로 "조약돌" 장착 요청 시 전리품 장착 요청에 "장착할 수 없는 아이템입니다" 오류 알림이 봇 기록에 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 "조약돌" 보유 상태'],
  techniques: ['동등 분할'],
  elements: ['item:조약돌'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-061',
  name: '장착 — 로비에서 다른 플레이어와 차례로 해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [물약장착, 조약돌장착],
});

test(procedure, async ({ game, admin, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 둘째 = 계정꺼내기(params.player2Id, params.player2Password, '두 번째 플레이어');

  const 봇에게시키고글 = async (명령: string, 조각: string): Promise<string | null> => {
    const 앞수 = (await 봇기록(admin, 둘째.아이디)).length;
    await 봇시키기(admin, 둘째.아이디, 명령);
    return 봇줄글(await 봇새줄(admin, 둘째.아이디, 앞수, 'toast', 15, (줄) => String(줄.data['Text'] ?? '').includes(조각)), 'Text');
  };

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원 · 두 번째 플레이어를 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [회원, 둘째]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 회원.아이디, 회원.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(물약장착, async () => {
    await test.step('봇으로 "체력 물약" 장착 요청', async () => {
      const 봇 = await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
      await verify('두 번째 플레이어 봇 접속 상태', (await 접속읽기(admin)).bots.includes(봇), true, { blocker: true });
      await verify('봇 기록에 "장착할 수 없는 아이템입니다" 오류 알림이 표시된다', await 봇에게시키고글('equip:체력 물약', '장착할 수 없는'), '장착할 수 없는 아이템입니다');
    });
  });

  await test.case(조약돌장착, async () => {
    await test.step('봇으로 "조약돌" 장착 요청', async () => {
      await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
      await verify('두 번째 플레이어 봇 "조약돌" 보유 상태', await 봇에게시키고글('buy:조약돌', '조약돌'), '조약돌 1개 구매', { blocker: true });
      await verify('전리품 장착 요청에 "장착할 수 없는 아이템입니다" 오류 알림이 봇 기록에 표시된다', await 봇에게시키고글('equip:조약돌', '장착할 수 없는'), '장착할 수 없는 아이템입니다');
    });
  });
});
