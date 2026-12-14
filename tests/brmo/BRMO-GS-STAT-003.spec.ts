import { defineCase, gameLog, repeatUntil, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내장비글, 던전인원, 맞으며서있기, 몇마리, 봇쓰러뜨리기, 여럿과던전으로, 인원글, 장비갖춰두기, 짝수반올림, 쓰러진봇수, 한마리만부르기, 한번싸우기 } from './helpers/dungeon.helper.js';
import { type 로그줄, 계정꺼내기, 기준으로되돌리기, 로그읽기, 받은피해, 설명안되는줄 } from './helpers/game-state.helper.js';
import { GM레벨, GM상태 } from './helpers/gm.helper.js';
import { 로비로 } from './helpers/play.helper.js';

export const spec = defineCase({
  tcId: 'BRMO-GS-STAT-003',
  name: 'BRMO-REQ-575 사슬 갑옷 탱커가 셋이서 임프에게 받은 피해가 12 로 기록된다',
  platforms: ['android'],
  precondition: ['탱커 · 레벨 5 · 사슬 갑옷 · 던전 3명(봇 둘 쓰러짐) · 임프 1마리'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    player2Id: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    player2Password: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    player3Id: z.string().describe('세 번째 플레이어 아이디').optional().meta({ secret: true, account: '세 번째 플레이어' }),
    player3Password: z.string().describe('세 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '세 번째 플레이어' }),
  }),
  expected: null,
});

test(spec, async ({ game, admin, params }) => {
  const 나 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 둘째 = 계정꺼내기(params.player2Id, params.player2Password, '두 번째 플레이어');
  const 셋째 = 계정꺼내기(params.player3Id, params.player3Password, '세 번째 플레이어');

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 계정을 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [나, 둘째, 셋째]);
  });
  const 받는피해 = (기본: number, 인원보정: number, 방어율: number): number => Math.max(5, 짝수반올림(기본 * 인원보정 * (1 - 방어율)));

  await test.step('시작 조건 맞추기', async () => {
    await 로비로(game, admin, 나.아이디, 나.비밀번호);
    await 장비갖춰두기(game, admin, 나.아이디, [['사슬 갑옷', '갑옷']]);
    await 여럿과던전으로(game, admin, 나, [둘째, 셋째], 0);
    await 한마리만부르기(game, 'imp');
    await GM레벨(game, 5);
    for (const 봇 of [둘째.아이디, 셋째.아이디]) await 봇쓰러뜨리기(admin, 봇);
    const 상태 = await GM상태(game);
    const 인원 = 인원글(await 던전인원(admin), await 쓰러진봇수(admin, [둘째.아이디, 셋째.아이디]));
    await verify('탱커 · 레벨 5 · 사슬 갑옷 · 던전 3명(봇 둘 쓰러짐) · 임프 1마리', `${상태['직업'] ?? ''} · 레벨 ${상태['레벨'] ?? ''} · ${await 내장비글(game)} · ${인원} · 임프 ${String(await 몇마리(game, 'imp'))}마리`, '탱커 · 레벨 5 · 사슬 갑옷 · 던전 3명(봇 둘 쓰러짐) · 임프 1마리', { blocker: true });
  });

  const 로그 = await gameLog((since) => 로그읽기(admin, since));
  await test.step('셋이 든 던전에서 임프에게 맞으며 처치', async () => {
    let 줄들: 로그줄[] = [];
    let 멈춤: unknown;
    try {
      await repeatUntil(
        async () => {
          if (받은피해(줄들, 나.아이디, 'Imp').length === 0) await 맞으며서있기(game, 'imp', 4);
          else await 한번싸우기(game, 'imp', 6);
        },
        {
          progress: async () => {
            줄들 = await 로그.lines();
            return 받은피해(줄들, 나.아이디, 'Imp').length;
          },
          goal: 1,
          stallMs: 60_000,
        },
      );
    } catch (오류) {
      멈춤 = 오류;
    }
    await verify.log('BRMO-REQ-575 사슬 갑옷 탱커가 셋이서 임프에게 받은 피해가 12 로 기록된다', 받은피해(줄들, 나.아이디, 'Imp').map((줄) => 줄.value), 받는피해(15, 1, 0.01 * 4 + 0.15));
    await verify.log('BRMO-REQ-157 던전 3명 인원 보정 1 을 곱한 받은 피해로 기록된다', 받은피해(줄들, 나.아이디, 'Imp').map((줄) => 줄.value), 받는피해(15, 1, 0.01 * 4 + 0.15));
    for (const 줄 of 설명안되는줄(줄들, 나.아이디, 3)) await verify.note('설명 안 되는 줄', 줄);
    if (멈춤 !== undefined) throw 멈춤;
  });
});
