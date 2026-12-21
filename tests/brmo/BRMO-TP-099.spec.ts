import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD알림 } from './components/hud-window.component.js';
import { 계정꺼내기, 기준으로되돌리기, 봇시키기 } from './helpers/game-state.helper.js';
import { 길드나와두기, 길드만들어두기, 길드새로열기, 길드장이름, 봇길드만들기, 봇길드원두기, 봇길드장두기, 봇켜두기, 초대창치우기, 시각글 } from './helpers/social.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 새알림기다리기 } from './helpers/wait.helper.js';

const 탈퇴알림 = defineCase({
  tcId: 'BRMO-FN-GUILD-021',
  name: '로비 길드원 봇이 길드 탈퇴 시 "<두 번째 플레이어> 님이 길드를 떠났습니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어와 같은 길드 상태'],
  elements: ['state:길드=있음'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    player2Id: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    player2Password: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
  }),
  expected: null,
});

const 추방됨 = defineCase({
  tcId: 'BRMO-FN-GUILD-026',
  name: '로비 길드장 봇이 일반 회원 추방 시 "길드 ’QA봇길드<시각>’에서 추방되었습니다" 오류 알림이 노출된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(검증 실패: 추방 오류 알림이 노출된다 · 화면 null)',
  precondition: ['두 번째 플레이어 길드의 길드원 상태'],
  techniques: ['동등 분할'],
  elements: ['state:길드=있음'],
  params: z.object({
    봇길드이름: z.string().min(1).max(7).describe('두 번째 플레이어 봇이 만들 길드 이름 앞부분 — 7자까지 · 뒤에 시각 5자리를 붙인다').default('QA봇길드'),
  }),
  expected: null,
});

const 이미길드 = defineCase({
  tcId: 'BRMO-FN-GUILD-039',
  name: '로비 다른 길드에 든 <두 번째 플레이어> 길드 초대 시 "<두 번째 플레이어> 님은 이미 길드에 있습니다" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['길드장 · 두 번째 플레이어 봇 다른 길드 있음 상태'],
  elements: ['state:길드=있음'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-099',
  name: '길드 — 로비에서 다른 플레이어와 차례로 해 본다 (4)',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [탈퇴알림, 이미길드, 추방됨],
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

  const 새이름 = (): string => `QA99-${String(Date.now()).slice(-6)}`;

  await test.case(탈퇴알림, async () => {
    await test.step('길드원 봇이 길드 탈퇴', async () => {
      await 초대창치우기(game, '거절');
      await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
      await 길드만들어두기(game, 새이름());
      await 봇길드원두기(game, admin, 둘째.아이디, 일반.아이디);
      const 길드 = await 길드새로열기(game);
      await verify('두 번째 플레이어와 같은 길드 상태', (await 길드.길드원줄찾기(둘째.아이디))?.글 ?? null, 둘째.아이디, { blocker: true });
      const 앞알림 = await new HUD알림(game).알림글들();
      await 봇시키기(admin, 둘째.아이디, 'guild_leave');
      await verify('"<두 번째 플레이어> 님이 길드를 떠났습니다" 알림이 노출된다', await 새알림기다리기(game, 앞알림, `${둘째.아이디} 님이 길드를 떠났습니다`), `${둘째.아이디} 님이 길드를 떠났습니다`);
    });
  });

  await test.case(이미길드, async () => {
    await test.step('다른 길드에 든 <두 번째 플레이어> 길드 초대', async () => {
      await 초대창치우기(game, '거절');
      await 길드나와두기(game);
      await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
      const 봇이름 = 새이름();
      const 봇알림 = await 봇길드만들기(admin, 둘째.아이디, 봇이름);
      await 길드만들어두기(game, 새이름());
      const 길드 = await 길드새로열기(game);
      await verify('길드장 · 두 번째 플레이어 봇 다른 길드 있음 상태', `길드장 ${String(await 길드장이름(길드))} · ${봇알림.includes(봇이름) ? '봇 다른 길드 있음' : 봇알림}`, `길드장 ${일반.아이디} · 봇 다른 길드 있음`, { blocker: true });
      const 앞알림 = await new HUD알림(game).알림글들();
      await 길드.초대(둘째.아이디);
      await verify('"<두 번째 플레이어> 님은 이미 길드에 있습니다" 문구가 노출된다', await 새알림기다리기(game, 앞알림, `${둘째.아이디} 님은 이미 길드에 있습니다`), `${둘째.아이디} 님은 이미 길드에 있습니다`);
    });
  });

  await test.case(추방됨, async ({ params }) => {
    await test.step('길드장 봇이 일반 회원 추방', async () => {
      const 봇길드 = `${params.봇길드이름}${시각글()}`;
      await 초대창치우기(game, '거절');
      await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
      await 봇길드장두기(game, admin, 둘째.아이디, 일반.아이디, 봇길드);
      await verify('두 번째 플레이어 길드의 길드원 상태', await 길드장이름(await 길드새로열기(game)), 둘째.아이디, { blocker: true });
      const 앞알림 = await new HUD알림(game).알림글들();
      await 봇시키기(admin, 둘째.아이디, `guild_kick:${일반.아이디}`);
      await verify('"길드 ’QA봇길드<시각>’에서 추방되었습니다" 오류 알림이 노출된다', await 새알림기다리기(game, 앞알림, `길드 ’${봇길드}’에서 추방되었습니다`), `길드 ’${봇길드}’에서 추방되었습니다`);
    });
  });
});
