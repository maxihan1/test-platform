import { defineCase, gameLog, repeatUntil, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD상단바 } from './components/hud-window.component.js';
import { 누적경험치, 단독던전으로, 던전인원, 무적인가, 인원글, 장비갖춰두기, 퀘스트보상받기, 퀘스트진행, 퀘스트진행글들, 한마리만부르기, 한번싸우기, 골드바뀔때까지 } from './helpers/dungeon.helper.js';
import { 계정꺼내기, 기준으로되돌리기, 로그읽기, 처치줄 } from './helpers/game-state.helper.js';
import { 상점에서사기 } from './helpers/items.helper.js';
import { GM골드, GM레벨, GM무적, GM상태, GM순간이동, GM퀘스트처음 } from './helpers/gm.helper.js';
import { 로비기다리기, 로비로, 지금장면 } from './helpers/play.helper.js';

export const spec = defineCase({
  tcId: 'BRMO-GS-QUEST-003',
  name: 'BRMO-REQ-515 보상 셋의 골드 합이 500 이다',
  platforms: ['android'],
  precondition: ['탱커 · 레벨 1 · 골드 600 · 혼자 · 무적 · 일일 퀘스트 처음'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ game, admin, params }) => {
  const 나 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');

  await test.cleanup('무적을 끄고 봇 · 점검 · QA 공지를 치우고 계정을 기준 상태로 되돌린다', async () => {
    if ((await 지금장면(game)) === '던전') await GM무적(game, false);
    await 기준으로되돌리기(admin, [나]);
  });

  await test.step('시작 조건 맞추기', async () => {
    await 로비로(game, admin, 나.아이디, 나.비밀번호);
    await 장비갖춰두기(game, admin, 나.아이디, []);
    await 단독던전으로(game, admin, 나, 0, true);
    await 한마리만부르기(game, 'imp');
    await GM레벨(game, 1);
    await GM골드(game, 600);
    await GM퀘스트처음(game);
    await GM무적(game, true);
    const 상태 = await GM상태(game);
    const 무적 = (await 무적인가(game)) ? '무적' : '무적 아님';
    const 퀘스트 = await 퀘스트진행글들(game);
    const 처음 = 퀘스트.split(' · ').every((글) => 글.startsWith('0/')) ? '일일 퀘스트 처음' : `일일 퀘스트 ${퀘스트}`;
    await verify('탱커 · 레벨 1 · 골드 600 · 혼자 · 무적 · 일일 퀘스트 처음', `${상태['직업'] ?? ''} · 레벨 ${상태['레벨'] ?? ''} · 골드 ${상태['골드'] ?? ''} · ${인원글(await 던전인원(admin), 0)} · ${무적} · ${처음}`, '탱커 · 레벨 1 · 골드 600 · 혼자 · 무적 · 일일 퀘스트 처음', { blocker: true });
  });

  const 로그 = await gameLog((since) => 로그읽기(admin, since));
  await test.step('조약돌 구매 · 임프 30마리 처치 · 보스 처치 후 보상 셋 받기', async () => {
    let 골드합 = 0;
    let 경험치합 = 0;
    let 멈춤: unknown;
    try {
      await 상점에서사기(game, '조약돌');
      await repeatUntil(() => 한번싸우기(game, 'imp', 8), {
        progress: () => 퀘스트진행(game, '임프 30마리 처치'),
        goal: 30,
        stallMs: 90_000,
      });
      await GM순간이동(game, 'boss');
      await repeatUntil(() => 한번싸우기(game, 'boss', 8), {
        progress: async () => 처치줄(await 로그.lines(), 나.아이디, 'ImpBoss').length,
        goal: 1,
        stallMs: 120_000,
      });
      await 로비기다리기(game, 60);
      const 바 = new HUD상단바(game);
      for (const 이름 of ['상점에서 물건 구매', '임프 30마리 처치', '던전 보스 처치']) {
        const 앞골드 = await 바.골드();
        const 앞누적 = 누적경험치(await GM상태(game));
        await 퀘스트보상받기(game, 이름);
        골드합 += (await 골드바뀔때까지(game, 앞골드, 10)) - 앞골드;
        경험치합 += 누적경험치(await GM상태(game)) - 앞누적;
      }
    } catch (오류) {
      멈춤 = 오류;
    }
    await verify('BRMO-REQ-515 보상 셋의 골드 합이 500 이다', 골드합, 500);
    await verify('BRMO-REQ-515 보상 셋의 경험치 합이 650 이다', 경험치합, 650);
    if (멈춤 !== undefined) throw 멈춤;
  });
});
