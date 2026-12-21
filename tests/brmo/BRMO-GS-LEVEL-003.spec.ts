import { defineCase, gameLog, repeatUntil, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내장비글, 단독던전으로, 던전인원, 인원글, 장비갖춰두기, 한마리만부르기, 한번싸우기 } from './helpers/dungeon.helper.js';
import { type 로그줄, 계정꺼내기, 기준으로되돌리기, 레벨업줄, 로그읽기, 설명안되는줄, 처치줄 } from './helpers/game-state.helper.js';
import { GM레벨, GM상태 } from './helpers/gm.helper.js';
import { 로비로 } from './helpers/play.helper.js';

export const spec = defineCase({
  tcId: 'BRMO-GS-LEVEL-003',
  name: 'BRMO-REQ-173 9마리째 처치 뒤 레벨이 1 오른 값으로 기록된다',
  platforms: ['android'],
  precondition: ['탱커 · 레벨 1 · 경험치 0 · 장비 없음 · 혼자'],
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
    await 장비갖춰두기(game, admin, 나.아이디, []);
    await 단독던전으로(game, admin, 나, 0, true);
    await 한마리만부르기(game, 'imp');
    await GM레벨(game, 1);
    const 상태 = await GM상태(game);
    await verify('탱커 · 레벨 1 · 경험치 0 · 장비 없음 · 혼자', `${상태['직업'] ?? ''} · 레벨 ${상태['레벨'] ?? ''} · 경험치 ${상태['경험치'] ?? ''} · ${await 내장비글(game)} · ${인원글(await 던전인원(admin), 0)}`, '탱커 · 레벨 1 · 경험치 0 · 장비 없음 · 혼자', { blocker: true });
  });

  const 로그 = await gameLog((since) => 로그읽기(admin, since));
  await test.step('임프를 하나씩 불러 9마리 처치', async () => {
    let 줄들: 로그줄[] = [];
    let 멈춤: unknown;
    try {
      await repeatUntil(() => 한번싸우기(game, 'imp', 8), {
        progress: async () => {
          줄들 = await 로그.lines();
          return 처치줄(줄들, 나.아이디, 'Imp').length;
        },
        goal: 9,
        stallMs: 60_000,
      });
    } catch (오류) {
      멈춤 = 오류;
    }
    const 처치들 = 처치줄(줄들, 나.아이디, 'Imp');
    const 레벨업 = 레벨업줄(줄들, 나.아이디)[0];
    const 여덟째 = 처치들[7]?.seq ?? Infinity;
    const 열째 = 처치들[9]?.seq ?? Infinity;
    const 때 = await verify('레벨 업 줄이 9마리째 처치 무렵에 기록된다', 레벨업 !== undefined && 레벨업.seq > 여덟째 && 레벨업.seq < 열째, true);
    const 레벨 = await verify.log('BRMO-REQ-173 9마리째 처치 뒤 레벨이 1 오른 값으로 기록된다', 레벨업줄(줄들, 나.아이디).map((줄) => 줄.by?.level), 1 + 1);
    await verify('9마리째 처치 뒤 레벨 업이 한 번 기록된다', 때 && 레벨, true);
    for (const 줄 of 설명안되는줄(줄들, 나.아이디, 1)) await verify.note('설명 안 되는 줄', 줄);
    if (멈춤 !== undefined) throw 멈춤;
  });
});
