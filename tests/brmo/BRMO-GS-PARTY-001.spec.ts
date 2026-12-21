import { defineCase, gameLog, repeatUntil, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 초대창 } from './components/hud-window.component.js';
import { 내장비글, 몇마리, 봇과던전으로, 장비갖춰두기, 짝수반올림, 파티인원, 한마리만부르기, 한번싸우기 } from './helpers/dungeon.helper.js';
import { type 로그줄, 계정꺼내기, 기준으로되돌리기, 로그읽기, 봇시키기, 설명안되는줄, 처치줄 } from './helpers/game-state.helper.js';
import { GM레벨, GM상태 } from './helpers/gm.helper.js';
import { 로비로 } from './helpers/play.helper.js';

export const spec = defineCase({
  tcId: 'BRMO-GS-PARTY-001',
  name: 'BRMO-REQ-390 2명 파티 처치 경험치에 파티 배율 1 + 0.1 × (파티 인원 − 1) 이 붙어 기록된다',
  platforms: ['android'],
  precondition: ['탱커 · 레벨 1 · 장비 없음 · 두 번째 플레이어와 2명 파티 · 임프 1마리'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    player2Id: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    player2Password: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
  }),
  expected: null,
});

test(spec, async ({ game, admin, params }) => {
  const 나 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 둘째 = 계정꺼내기(params.player2Id, params.player2Password, '두 번째 플레이어');

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 계정을 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [나, 둘째]);
  });

  await test.step('시작 조건 맞추기', async () => {
    await 로비로(game, admin, 나.아이디, 나.비밀번호);
    await 장비갖춰두기(game, admin, 나.아이디, []);
    await 봇과던전으로(game, admin, 나, 둘째);
    await 봇시키기(admin, 둘째.아이디, `party_invite:${나.아이디}`);
    await (await 초대창.뜰때까지(game, '파티 초대')).수락();
    await 한마리만부르기(game, 'imp');
    await GM레벨(game, 1);
    const 상태 = await GM상태(game);
    await verify('탱커 · 레벨 1 · 장비 없음 · 두 번째 플레이어와 2명 파티 · 임프 1마리', `${상태['직업'] ?? ''} · 레벨 ${상태['레벨'] ?? ''} · ${await 내장비글(game)} · 두 번째 플레이어와 ${String(await 파티인원(game))}명 파티 · 임프 ${String(await 몇마리(game, 'imp'))}마리`, '탱커 · 레벨 1 · 장비 없음 · 두 번째 플레이어와 2명 파티 · 임프 1마리', { blocker: true });
  });

  const 로그 = await gameLog((since) => 로그읽기(admin, since));
  await test.step('파티를 맺은 채 임프 1마리 처치', async () => {
    let 줄들: 로그줄[] = [];
    let 멈춤: unknown;
    try {
      await repeatUntil(
        async () => {
          await 한번싸우기(game, 'imp', 6);
        },
        {
          progress: async () => {
            줄들 = await 로그.lines();
            return 처치줄(줄들, 나.아이디, 'Imp').length;
          },
          goal: 1,
          stallMs: 60_000,
        },
      );
    } catch (오류) {
      멈춤 = 오류;
    }
    await verify.log('BRMO-REQ-390 2명 파티 처치 경험치에 파티 배율 1 + 0.1 × (파티 인원 − 1) 이 붙어 기록된다', 처치줄(줄들, 나.아이디, 'Imp').map((줄) => 줄.exp), 짝수반올림(12 * (1 + 0.1 * (2 - 1))));
    for (const 줄 of 설명안되는줄(줄들, 나.아이디, 2)) await verify.note('설명 안 되는 줄', 줄);
    if (멈춤 !== undefined) throw 멈춤;
  });
});
