import { defineCase, gameLog, repeatUntil, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내장비글, 단독던전으로, 던전인원, 맞으며서있기, 몇마리, 인원글, 장비갖춰두기, 짝수반올림, 퀘스트진행, 한마리만부르기, 한번싸우기 } from './helpers/dungeon.helper.js';
import { type 로그줄, 계정꺼내기, 기준으로되돌리기, 로그읽기, 받은피해, 설명안되는줄, 준피해, 처치줄 } from './helpers/game-state.helper.js';
import { GM레벨, GM상태 } from './helpers/gm.helper.js';
import { 로비로 } from './helpers/play.helper.js';

export const spec = defineCase({
  tcId: 'BRMO-GS-STAT-001',
  name: 'BRMO-REQ-571 임프에게 준 피해가 10 으로 기록된다',
  platforms: ['android'],
  precondition: ['탱커 · 레벨 1 · 장비 없음 · 혼자 · 임프 1마리'],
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
  const 받는피해 = (기본: number, 인원보정: number, 방어율: number): number => Math.max(5, 짝수반올림(기본 * 인원보정 * (1 - 방어율)));
  const 주는피해 = (기본: number, 공격배율: number): number => 짝수반올림(기본 * 공격배율);
  let 앞진행 = 0;

  await test.step('시작 조건 맞추기', async () => {
    await 로비로(game, admin, 나.아이디, 나.비밀번호);
    await 장비갖춰두기(game, admin, 나.아이디, []);
    await 단독던전으로(game, admin, 나, 0, true);
    await 한마리만부르기(game, 'imp');
    await GM레벨(game, 1);
    const 상태 = await GM상태(game);
    await verify('탱커 · 레벨 1 · 장비 없음 · 혼자 · 임프 1마리', `${상태['직업'] ?? ''} · 레벨 ${상태['레벨'] ?? ''} · ${await 내장비글(game)} · ${인원글(await 던전인원(admin), 0)} · 임프 ${String(await 몇마리(game, 'imp'))}마리`, '탱커 · 레벨 1 · 장비 없음 · 혼자 · 임프 1마리', { blocker: true });
    앞진행 = await 퀘스트진행(game, '임프 30마리 처치');
  });

  const 로그 = await gameLog((since) => 로그읽기(admin, since));
  await test.step('전투 망치로 임프 1마리 처치', async () => {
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
            return 처치줄(줄들, 나.아이디, 'Imp').length;
          },
          goal: 1,
          stallMs: 60_000,
        },
      );
    } catch (오류) {
      멈춤 = 오류;
    }
    await verify.log('BRMO-REQ-571 임프에게 준 피해가 10 으로 기록된다', 준피해(줄들, 나.아이디, 'Imp').map((줄) => 줄.value), 주는피해(10, 1));
    await verify.log('BRMO-REQ-155 임프에게 받은 피해가 인원 보정 0.5 를 곱해 반올림한 값으로 기록된다', 받은피해(줄들, 나.아이디, 'Imp').map((줄) => 줄.value), 받는피해(15, 0.5, 0));
    await verify.log('BRMO-REQ-161 받은 피해가 공식 값을 짝수 쪽으로 반올림한 값으로 기록된다', 받은피해(줄들, 나.아이디, 'Imp').map((줄) => 줄.value), 짝수반올림(15 * 0.5));
    await verify.log('BRMO-REQ-181 임프 처치 경험치가 12 로 기록된다', 처치줄(줄들, 나.아이디, 'Imp').map((줄) => 줄.exp), 12);
    await verify.log('BRMO-REQ-186 임프 처치 골드가 3 ~ 7 로 기록된다', 처치줄(줄들, 나.아이디, 'Imp').map((줄) => 줄.gold), { min: 3, max: 7 });
    await verify('BRMO-REQ-312 임프 1마리 처치 뒤 처치 퀘스트 진행이 1 오른다', (await 퀘스트진행(game, '임프 30마리 처치')) - 앞진행, 1);
    for (const 줄 of 설명안되는줄(줄들, 나.아이디, 1)) await verify.note('설명 안 되는 줄', 줄);
    if (멈춤 !== undefined) throw 멈춤;
  });
});
