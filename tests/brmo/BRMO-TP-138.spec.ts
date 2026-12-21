import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 바뀔때까지읽기 } from './helpers/wait.helper.js';
import { 계정꺼내기, 계정되돌리기, 기준으로되돌리기, 봇끄기, 봇시키기, 봇켜기, 접속읽기 } from './helpers/game-state.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 초대창 } from './components/hud-window.component.js';
import { 친구파티창 } from './pages/friend-party.page.js';

const 오프라인친구레벨 = defineCase({
  tcId: 'BRMO-FN-GAPI-001',
  name: '세 번째 플레이어와 친구 · 접속 안 함 상태에서 친구 레벨을 바꾼 뒤 1분 기다리기 시 오프라인 친구 줄 레벨이 바뀐 값으로 표시된다',
  platforms: ['android'],
  precondition: ['세 번째 플레이어와 친구 · 접속 안 함 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    player3Id: z.string().describe('세 번째 플레이어 아이디').optional().meta({ secret: true, account: '세 번째 플레이어' }),
    player3Password: z.string().describe('세 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '세 번째 플레이어' }),
    바꿀레벨: z.number().int().min(2).max(30).describe('세 번째 플레이어에게 넣을 레벨 — 2~30').default(7),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-138',
  name: '게임 API — 로비에서 다른 플레이어와 차례로 해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [오프라인친구레벨],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 셋째 = 계정꺼내기(params.player3Id, params.player3Password, '세 번째 플레이어');
  const 친구레벨 = async (): Promise<number | null> => {
    const 줄 = await (await 친구파티창.열기(game)).친구줄찾기(셋째.아이디);
    const 맞음 = /Lv\.?\s*(\d+)/.exec(줄?.글 ?? '');
    return 맞음?.[1] === undefined ? null : Number(맞음[1]);
  };

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원 · 세 번째 플레이어를 기준 상태로 되돌린다(친구 · 레벨)', async () => {
    await 기준으로되돌리기(admin, [일반, 셋째]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(오프라인친구레벨, async ({ params: 칸 }) => {
    await test.step('세 번째 플레이어 봇과 친구를 맺은 뒤 봇 끄기', async () => {
      await 봇켜기(admin, 셋째.아이디, 셋째.비밀번호);
      await 봇시키기(admin, 셋째.아이디, `friend_add:${일반.아이디}`);
      await (await 초대창.뜰때까지(game, '친구 신청')).수락();
      await 봇끄기(admin, 셋째.아이디);
      const 친구 = await (await 친구파티창.열기(game)).이름줄기다리기('친구', 셋째.아이디);
      const 접속안함 = !(await 접속읽기(admin)).players.some((p) => p.user === 셋째.아이디);
      await verify('세 번째 플레이어와 친구 · 접속 안 함 상태', 친구.구역 === '친구' && 접속안함, true, { blocker: true });
    });
    await test.step('친구 레벨을 바꾼 뒤 1분 기다리기', async () => {
      await 계정되돌리기(admin, 셋째.아이디, 셋째.비밀번호, 'raw', { level: 칸.바꿀레벨, charName: 셋째.아이디 });
      const 레벨 = await 바뀔때까지읽기(친구레벨, (값) => 값 === 칸.바꿀레벨, 75);
      await verify('오프라인 친구 줄 레벨이 바뀐 값으로 표시된다', 레벨, 칸.바꿀레벨);
    });
  });
});
