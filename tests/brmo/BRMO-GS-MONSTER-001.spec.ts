import { defineCase, gameLog, repeatUntil, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내장비글, 단독던전으로, 던전인원, 몇마리, 인원글, 장비갖춰두기, 퀘스트진행, 퀘스트진행글들, 한마리만부르기, 한번싸우기 } from './helpers/dungeon.helper.js';
import { type 로그줄, 계정꺼내기, 기준으로되돌리기, 로그읽기, 설명안되는줄, 처치줄 } from './helpers/game-state.helper.js';
import { GM레벨, GM상태, GM퀘스트처음 } from './helpers/gm.helper.js';
import { 로비로 } from './helpers/play.helper.js';

export const spec = defineCase({
  tcId: 'BRMO-GS-MONSTER-001',
  name: 'BRMO-REQ-010 던지는 임프 처치 뒤 임프 처치 퀘스트 진행이 1 오른다',
  platforms: ['android'],
  precondition: ['탱커 · 레벨 1 · 장비 없음 · 혼자 · 일일 퀘스트 처음 · 던지는 임프 1마리'],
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

  let 앞진행 = 0;

  await test.step('시작 조건 맞추기', async () => {
    await 로비로(game, admin, 나.아이디, 나.비밀번호);
    await 장비갖춰두기(game, admin, 나.아이디, []);
    await 단독던전으로(game, admin, 나, 0, true);
    await 한마리만부르기(game, 'thrower');
    await GM레벨(game, 1);
    await GM퀘스트처음(game);
    const 상태 = await GM상태(game);
    const 퀘스트 = await 퀘스트진행글들(game);
    const 처음 = 퀘스트.split(' · ').every((글) => 글.startsWith('0/')) ? '일일 퀘스트 처음' : `일일 퀘스트 ${퀘스트}`;
    await verify('탱커 · 레벨 1 · 장비 없음 · 혼자 · 일일 퀘스트 처음 · 던지는 임프 1마리', `${상태['직업'] ?? ''} · 레벨 ${상태['레벨'] ?? ''} · ${await 내장비글(game)} · ${인원글(await 던전인원(admin), 0)} · ${처음} · 던지는 임프 ${String(await 몇마리(game, 'thrower'))}마리`, '탱커 · 레벨 1 · 장비 없음 · 혼자 · 일일 퀘스트 처음 · 던지는 임프 1마리', { blocker: true });
    앞진행 = await 퀘스트진행(game, '임프 30마리 처치');
  });

  const 로그 = await gameLog((since) => 로그읽기(admin, since));
  await test.step('던지는 임프 1마리 처치', async () => {
    let 줄들: 로그줄[] = [];
    let 멈춤: unknown;
    try {
      await repeatUntil(() => 한번싸우기(game, 'thrower', 8), {
        progress: async () => {
          줄들 = await 로그.lines();
          return 처치줄(줄들, 나.아이디, 'VandalImp').length;
        },
        goal: 1,
        stallMs: 90_000,
      });
    } catch (오류) {
      멈춤 = 오류;
    }
    for (const 줄 of 설명안되는줄(줄들, 나.아이디, 1)) await verify.note('설명 안 되는 줄', 줄);
    if (멈춤 !== undefined) throw 멈춤;
    await verify('BRMO-REQ-010 던지는 임프 처치 뒤 임프 처치 퀘스트 진행이 1 오른다', (await 퀘스트진행(game, '임프 30마리 처치')) - 앞진행, 1);
  });
});
