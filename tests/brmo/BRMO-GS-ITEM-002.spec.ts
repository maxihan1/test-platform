import { defineCase, gameLog, repeatUntil, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내장비글, 단독던전으로, 던전인원, 몇마리, 인원글, 장비갖춰두기, 짝수반올림, 한마리만부르기, 한번싸우기 } from './helpers/dungeon.helper.js';
import { type 로그줄, 계정꺼내기, 기준으로되돌리기, 로그읽기, 설명안되는줄, 처치줄 } from './helpers/game-state.helper.js';
import { GM레벨, GM상태 } from './helpers/gm.helper.js';
import { 로비로 } from './helpers/play.helper.js';

export const spec = defineCase({
  tcId: 'BRMO-GS-ITEM-002',
  name: 'BRMO-REQ-508 행운의 반지를 낀 처치 골드에 골드 획득 효과가 붙어 기록된다',
  platforms: ['android'],
  precondition: ['탱커 · 레벨 1 · 행운의 반지 · 혼자 · 임프 1마리'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ game, admin, params }) => {
  const 나 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 계정을 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [나]);
  });

  await test.step('시작 조건 맞추기', async () => {
    await 로비로(game, admin, 나.아이디, 나.비밀번호);
    await 장비갖춰두기(game, admin, 나.아이디, [['행운의 반지', '장신구']]);
    await 단독던전으로(game, admin, 나, 0, true);
    await 한마리만부르기(game, 'imp');
    await GM레벨(game, 1);
    const 상태 = await GM상태(game);
    await verify('탱커 · 레벨 1 · 행운의 반지 · 혼자 · 임프 1마리', `${상태['직업'] ?? ''} · 레벨 ${상태['레벨'] ?? ''} · ${await 내장비글(game)} · ${인원글(await 던전인원(admin), 0)} · 임프 ${String(await 몇마리(game, 'imp'))}마리`, '탱커 · 레벨 1 · 행운의 반지 · 혼자 · 임프 1마리', { blocker: true });
  });

  const 로그 = await gameLog((since) => 로그읽기(admin, since));
  await test.step('행운의 반지를 낀 채 임프 1마리 처치', async () => {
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
    await verify.log('BRMO-REQ-508 행운의 반지를 낀 처치 골드에 골드 획득 효과가 붙어 기록된다', 처치줄(줄들, 나.아이디, 'Imp').map((줄) => 줄.gold), { min: 짝수반올림(3 * 1.2), max: 짝수반올림(7 * 1.2) });
    for (const 줄 of 설명안되는줄(줄들, 나.아이디, 1)) await verify.note('설명 안 되는 줄', 줄);
    if (멈춤 !== undefined) throw 멈춤;
  });
});
