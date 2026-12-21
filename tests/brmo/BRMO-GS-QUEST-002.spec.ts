import { defineCase, gameLog, repeatUntil, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD상단바 } from './components/hud-window.component.js';
import { 내장비글, 누적경험치, 단독던전으로, 던전인원, 무적인가, 인원글, 장비갖춰두기, 퀘스트보상받기, 퀘스트진행, 퀘스트진행글들, 한마리만부르기, 한번싸우기, 골드바뀔때까지 } from './helpers/dungeon.helper.js';
import { 계정꺼내기, 기준으로되돌리기, 로그읽기, 처치줄 } from './helpers/game-state.helper.js';
import { GM레벨, GM무적, GM상태, GM퀘스트처음 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';

export const spec = defineCase({
  tcId: 'BRMO-GS-QUEST-002',
  name: 'BRMO-REQ-320 처치마다 "임프 30마리 처치" 진행이 1씩 올라 30 이 된다',
  platforms: ['android'],
  precondition: ['탱커 · 레벨 1 · 현자의 목걸이 · 혼자 · 무적 · 일일 퀘스트 처음'],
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
    await 장비갖춰두기(game, admin, 나.아이디, [['현자의 목걸이', '장신구']]);
    await 단독던전으로(game, admin, 나, 0, true);
    await 한마리만부르기(game, 'imp');
    await GM레벨(game, 1);
    await GM퀘스트처음(game);
    await GM무적(game, true);
    const 상태 = await GM상태(game);
    const 무적 = (await 무적인가(game)) ? '무적' : '무적 아님';
    const 퀘스트 = await 퀘스트진행글들(game);
    const 처음 = 퀘스트.split(' · ').every((글) => 글.startsWith('0/')) ? '일일 퀘스트 처음' : `일일 퀘스트 ${퀘스트}`;
    await verify('탱커 · 레벨 1 · 현자의 목걸이 · 혼자 · 무적 · 일일 퀘스트 처음', `${상태['직업'] ?? ''} · 레벨 ${상태['레벨'] ?? ''} · ${await 내장비글(game)} · ${인원글(await 던전인원(admin), 0)} · ${무적} · ${처음}`, '탱커 · 레벨 1 · 현자의 목걸이 · 혼자 · 무적 · 일일 퀘스트 처음', { blocker: true });
  });

  const 로그 = await gameLog((since) => 로그읽기(admin, since));
  await test.step('임프 30마리 처치 후 퀘스트 [보상 받기] 버튼 선택', async () => {
    let 진행 = 0;
    const 어긋남: string[] = [];
    let 멈춤: unknown;
    try {
      await repeatUntil(() => 한번싸우기(game, 'imp', 8), {
        progress: async () => {
          const 처치수 = 처치줄(await 로그.lines(), 나.아이디).filter((줄) => 줄.npc === 'Imp' || 줄.npc === 'VandalImp').length;
          진행 = await 퀘스트진행(game, '임프 30마리 처치');
          if (진행 !== Math.min(처치수, 30)) 어긋남.push(`처치 ${String(처치수)} · 진행 ${String(진행)}`);
          return 진행;
        },
        goal: 30,
        stallMs: 90_000,
      });
    } catch (오류) {
      멈춤 = 오류;
    }
    const 같이오름 = await verify('처치 수와 진행이 걸음마다 같이 오른다', 어긋남.join(' / ') || '없음', '없음');
    const 끝값 = await verify('진행이 30 이 된다', 진행, 30);
    await verify('BRMO-REQ-320 처치마다 "임프 30마리 처치" 진행이 1씩 올라 30 이 된다', 같이오름 && 끝값, true);
    if (멈춤 !== undefined) throw 멈춤;
    const 바 = new HUD상단바(game);
    const 앞골드 = await 바.골드();
    const 앞누적 = 누적경험치(await GM상태(game));
    await 퀘스트보상받기(game, '임프 30마리 처치');
    const 뒤골드 = await 골드바뀔때까지(game, 앞골드, 10);
    const 뒤누적 = 누적경험치(await GM상태(game));
    await verify('BRMO-REQ-512 보상 받기 앞뒤 골드 차이가 150 이다', 뒤골드 - 앞골드, 150);
    await verify('BRMO-REQ-511 현자의 목걸이를 낀 채 받은 퀘스트 경험치가 보정 없이 퀘스트 표 값이다', 뒤누적 - 앞누적, 200);
  });
});
