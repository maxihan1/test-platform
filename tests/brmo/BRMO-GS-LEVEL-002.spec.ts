import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD상단바 } from './components/hud-window.component.js';
import { 내장비글, 누적경험치, 레벨셈, 장비갖춰두기, 퀘스트보상받기, 퀘스트진행, 골드바뀔때까지 } from './helpers/dungeon.helper.js';
import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { GM레벨, GM상태, GM퀘스트채우기, GM퀘스트처음 } from './helpers/gm.helper.js';
import { 로비로 } from './helpers/play.helper.js';

export const spec = defineCase({
  tcId: 'BRMO-GS-LEVEL-002',
  name: 'BRMO-REQ-174 보상 받기 뒤 레벨 1 에서 한 번에 여러 레벨이 오른다',
  platforms: ['android'],
  precondition: ['레벨 1 · 경험치 0 · 현자의 목걸이 · "던전 보스 처치" 목표 채움'],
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
    await 장비갖춰두기(game, admin, 나.아이디, [['현자의 목걸이', '장신구']]);
    await GM레벨(game, 1);
    await GM퀘스트처음(game);
    await GM퀘스트채우기(game);
    const 상태 = await GM상태(game);
    const 보스 = await 퀘스트진행(game, '던전 보스 처치');
    const 목표 = 보스 >= 1 ? '"던전 보스 처치" 목표 채움' : `"던전 보스 처치" 진행 ${String(보스)}`;
    await verify('레벨 1 · 경험치 0 · 현자의 목걸이 · "던전 보스 처치" 목표 채움', `레벨 ${상태['레벨'] ?? ''} · 경험치 ${상태['경험치'] ?? ''} · ${await 내장비글(game)} · ${목표}`, '레벨 1 · 경험치 0 · 현자의 목걸이 · "던전 보스 처치" 목표 채움', { blocker: true });
  });

  await test.step('"던전 보스 처치" 줄 [보상 받기] 버튼 선택', async () => {
    const 바 = new HUD상단바(game);
    const 앞골드 = await 바.골드();
    const 앞누적 = 누적경험치(await GM상태(game));
    await 퀘스트보상받기(game, '던전 보스 처치');
    const 뒤골드 = await 골드바뀔때까지(game, 앞골드, 10);
    const 뒤상태 = await GM상태(game);
    await verify('BRMO-REQ-174 보상 받기 뒤 레벨 1 에서 한 번에 여러 레벨이 오른다', Number(뒤상태['레벨']), 레벨셈(앞누적 + 400));
    await verify('BRMO-REQ-183 현자의 목걸이를 낀 채 받은 퀘스트 경험치가 보정 없이 퀘스트 표 값이다', 누적경험치(뒤상태) - 앞누적, 400);
    await verify('BRMO-REQ-513 보상 받기 앞뒤 골드 차이가 300 이다', 뒤골드 - 앞골드, 300);
  });
});
