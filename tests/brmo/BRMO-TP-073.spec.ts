import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정꺼내기, 기준으로되돌리기, 봇기록, 봇시키기 } from './helpers/game-state.helper.js';
import { 봇새줄, 봇줄글, 봇켜두기 } from './helpers/social.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';

const 장착판매 = defineCase({
  tcId: 'BRMO-FN-SELL-012',
  name: '봇으로 장착 중인 "녹슨 단검" 판매 요청 시 봇 기록에 "장착 중인 아이템은 팔 수 없습니다" 오류 알림이 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 "녹슨 단검" 장착 상태'],
  techniques: ['동등 분할'],
  elements: ['item:녹슨 단검'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    player2Id: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    player2Password: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-073',
  name: '판매 — 로비에서 다른 플레이어와 차례로 해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [장착판매],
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

  await test.case(장착판매, async () => {
    await test.step('봇으로 장착 중인 "녹슨 단검" 판매 요청', async () => {
      await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
      await 봇에게시키고글('buy:녹슨 단검', '녹슨 단검');
      await verify('두 번째 플레이어 봇 "녹슨 단검" 장착 상태', await 봇에게시키고글('equip:녹슨 단검', '장착'), '녹슨 단검 장착', { blocker: true });
      await verify('봇 기록에 "장착 중인 아이템은 팔 수 없습니다" 오류 알림이 표시된다', await 봇에게시키고글('sell:녹슨 단검', '팔 수 없'), '장착 중인 아이템은 팔 수 없습니다');
    });
  });
});
