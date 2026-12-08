import { defineCase, gameLog, repeatUntil, test, verify } from '@platform/kit';

import { GM퀘스트처음, 계정, 계정되돌리기, 봇모두끄기 } from './helpers/game-state.helper.js';
import { 가까운적공격, 미션로그, 미션시작맞추기, 처치줄, 퀘스트보상받기 } from './helpers/mission.helper.js';
import { 기준상태로그인, 로비로, 장면기다리기, 창모두닫기 } from './helpers/scene.helper.js';
import { 퀘스트창 } from './pages/quest.page.js';

export const spec = defineCase({
  tcId: 'BRMO-GS-QUEST-003',
  name: '보스 임프 처치 후 로비에서 퀘스트 창 [보상 받기] 시 미션 로그가 기획서 값으로 기록된다',
  platforms: ['android'],
  precondition: ['탱커 · 레벨 1 · 경험치 0 · 현자의 목걸이 · 혼자 · 무적 · 퀘스트 처음 · 보스 방'],
  params: null,
  expected: null,
});

test(spec, async ({ game, admin }) => {
  await test.cleanup('봇을 끄고 쓴 계정을 기준 상태로 되돌린다', async () => {
    await 봇모두끄기(admin);
    await 계정되돌리기(admin, '일반 회원', 'base');
  });
  const 회원 = 계정('일반 회원');
  await 기준상태로그인(game, admin, 회원.아이디, 회원.비밀번호);
  await 로비로(game, admin);
  await 미션시작맞추기(game, admin, { 자리: 0, 레벨: 1, 경험치: 0, 장비: ['현자의 목걸이'], 무적: true, 보스방: true });
  await GM퀘스트처음(game);
  const 로그 = await gameLog(미션로그(admin, '일반 회원'));
  await test.step('보스 임프 처치 후 로비에서 퀘스트 창 [보상 받기]', async () => {
    let 멈춤: unknown;
    try {
      await repeatUntil(() => 가까운적공격(game, 'ImpBoss', 8), { progress: async () => 처치줄(await 로그.lines(), 'ImpBoss').length, goal: 1, stallMs: 180_000 });
    } catch (e) {
      멈춤 = e;
    }
    if (멈춤 !== undefined) throw 멈춤;
    await 장면기다리기(game, ['CharSelect', 'PostGame'], 30_000);
    await 로비로(game, admin);
    await 창모두닫기(game);
    const 창 = await 퀘스트창.열기(game);
    await verify('보스 처치 뒤 [던전 보스 처치] 진행 값이 1/1 으로 확인된다', await 창.진행글기다리기('던전 보스 처치', '1/1'), '1/1');
    const 차이 = await 퀘스트보상받기(game, '던전 보스 처치');
    await verify('[보상 받기] 앞뒤 골드 차이 300 · 경험치 차이 400 이 확인된다', `골드 차이 ${String(차이.골드)} · 경험치 차이 ${String(차이.경험치)}`, '골드 차이 300 · 경험치 차이 400');
    await verify('현자의 목걸이 낀 채 받은 보상 경험치 앞뒤 차이 값이 400 으로 확인된다', 차이.경험치, 400);
  });
});
