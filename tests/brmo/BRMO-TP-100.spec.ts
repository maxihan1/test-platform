import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD창, 초대창 } from './components/hud-window.component.js';
import { 계정꺼내기, 기준으로되돌리기, 봇시키기 } from './helpers/game-state.helper.js';
import { 봇접속상태, 봇켜두기, 초대창가림막, 초대창치우기 } from './helpers/social.helper.js';
import { 열린창모두닫기 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 가방창 } from './pages/bag.page.js';

const 가림막 = defineCase({
  tcId: 'BRMO-FN-INVITE-001',
  name: '로비 봇 친구 신청 뒤 초대 창 뒤 가림막 읽기 시 초대 창 뒤에 어두운 가림막이 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 로비 접속 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    player2Id: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    player2Password: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
  }),
  expected: null,
});

const 버튼글 = defineCase({
  tcId: 'BRMO-FN-INVITE-002',
  name: '로비 봇 파티 초대 뒤 초대 창 버튼 읽기 시 초대 창 버튼이 [수락] · [거절] 로 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 로비 접속 상태'],
  params: null,
  expected: null,
});

const 거절닫힘 = defineCase({
  tcId: 'BRMO-FN-INVITE-003',
  name: '로비 초대 창 [거절] 버튼 선택 시 초대 창이 닫힌다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 로비 접속 상태'],
  params: null,
  expected: null,
});

const 가방그대로 = defineCase({
  tcId: 'BRMO-FN-INVITE-004',
  name: '로비 가방 창이 열린 채 봇 친구 신청 받기 시 가방 창이 그대로 노출된다',
  platforms: ['android'],
  precondition: ['가방 창 열림 · 두 번째 플레이어 봇 로비 접속 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-100',
  name: '초대 창 — 로비에서 다른 플레이어와 차례로 해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [가림막, 버튼글, 거절닫힘, 가방그대로],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 둘째 = 계정꺼내기(params.player2Id, params.player2Password, '두 번째 플레이어');

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원 · 두 번째 플레이어를 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [일반, 둘째]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  const 둘째접속 = async (): Promise<string> => {
    await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
    return 봇접속상태(admin, 둘째.아이디);
  };

  await test.case(가림막, async () => {
    await test.step('봇 친구 신청 뒤 초대 창 뒤 가림막 읽기', async () => {
      await 초대창치우기(game, '거절');
      await verify('두 번째 플레이어 봇 로비 접속 상태', await 둘째접속(), '로비 접속', { blocker: true });
      await 봇시키기(admin, 둘째.아이디, `friend_add:${일반.아이디}`);
      await 초대창.뜰때까지(game, '친구 신청');
      await verify('초대 창 뒤에 어두운 가림막이 노출된다', await 초대창가림막(game), '어둡게 덮음');
    });
  });

  await test.case(버튼글, async () => {
    await test.step('봇 파티 초대 뒤 초대 창 버튼 읽기', async () => {
      await 초대창치우기(game, '거절');
      await verify('두 번째 플레이어 봇 로비 접속 상태', await 둘째접속(), '로비 접속', { blocker: true });
      await 봇시키기(admin, 둘째.아이디, `party_invite:${일반.아이디}`);
      const 뜬창 = await 초대창.뜰때까지(game, '파티 초대');
      await verify('초대 창 버튼이 [수락] · [거절] 로 표시된다', (await 뜬창.단추글들()).join(' · '), '수락 · 거절');
    });
  });

  await test.case(거절닫힘, async () => {
    await test.step('초대 창 [거절] 버튼 선택', async () => {
      await verify('두 번째 플레이어 봇 로비 접속 상태', await 둘째접속(), '로비 접속', { blocker: true });
      if (!(await 초대창.떠있나(game))) await 봇시키기(admin, 둘째.아이디, `party_invite:${일반.아이디}`);
      const 뜬창 = await 초대창.뜰때까지(game, '파티 초대');
      await 뜬창.거절();
      await verify('초대 창이 닫힌다', await 초대창.떠있나(game), false);
    });
  });

  await test.case(가방그대로, async () => {
    await test.step('가방 창이 열린 채 봇 친구 신청 받기', async () => {
      await 초대창치우기(game, '거절');
      await 열린창모두닫기(game);
      await 가방창.열기(game);
      const 가방열림 = await new HUD창(game, '가방').열렸나();
      await verify('가방 창 열림 · 두 번째 플레이어 봇 로비 접속 상태', `${가방열림 ? '가방 창 열림' : '가방 창 닫힘'} · ${await 둘째접속()}`, '가방 창 열림 · 로비 접속', { blocker: true });
      await 봇시키기(admin, 둘째.아이디, `friend_add:${일반.아이디}`);
      await 초대창.뜰때까지(game, '친구 신청');
      await verify('가방 창이 그대로 노출된다', await new HUD창(game, '가방').열렸나(), true);
    });
  });
});
