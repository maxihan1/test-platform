import { defineCase, gameLog, repeatUntil, test, verify } from '@platform/kit';

import { GM퀘스트처음, 계정, 계정되돌리기, 봇모두끄기 } from './helpers/game-state.helper.js';
import { 가까운적공격, 미션로그, 미션시작맞추기, 처치줄, 파티맺기, 퀘스트보상받기, 퀘스트진행수 } from './helpers/mission.helper.js';
import { 기준상태로그인, 로비로 } from './helpers/scene.helper.js';

export const spec = defineCase({
  tcId: 'BRMO-GS-QUEST-002',
  name: '임프와 던지는 임프 30마리 처치 후 퀘스트 창 [보상 받기] 시 미션 로그가 기획서 값으로 기록된다',
  platforms: ['android'],
  precondition: ['탱커 · 레벨 1 · 현자의 목걸이 · 두 번째 플레이어와 파티 · 무적 · 퀘스트 처음 · 던전'],
  params: null,
  expected: null,
});

test(spec, async ({ game, admin }) => {
  await test.cleanup('봇을 끄고 쓴 계정을 기준 상태로 되돌린다', async () => {
    await 봇모두끄기(admin);
    await 계정되돌리기(admin, '일반 회원', 'base');
    await 계정되돌리기(admin, '두 번째 플레이어', 'base');
  });
  const 회원 = 계정('일반 회원');
  await 기준상태로그인(game, admin, 회원.아이디, 회원.비밀번호);
  await 로비로(game, admin);
  await 파티맺기(game, admin, ['두 번째 플레이어']);
  await 미션시작맞추기(game, admin, { 자리: 0, 레벨: 1, 장비: ['현자의 목걸이'], 동료: ['두 번째 플레이어'], 무적: true });
  await GM퀘스트처음(game);
  const 로그 = await gameLog(미션로그(admin, '일반 회원'));
  await test.step('임프와 던지는 임프 30마리 처치 후 퀘스트 창 [보상 받기]', async () => {
    let 멈춤: unknown;
    const 처치수 = async (): Promise<number> => 처치줄(await 로그.lines()).length;
    try {
      const 처음 = await 퀘스트진행수(game, '임프 30마리 처치');
      await repeatUntil(() => 가까운적공격(game, 'Imp', 5), { progress: 처치수, goal: 1, stallMs: 90_000 });
      const 하나뒤 = await 퀘스트진행수(game, '임프 30마리 처치');
      await verify('파티 · 목걸이 낀 채 처치 1마리당 진행 차이 값이 1 으로 확인된다', 하나뒤 - 처음, 1);
      await repeatUntil(() => 가까운적공격(game, 'VandalImp', 5), { progress: async () => 처치줄(await 로그.lines(), 'VandalImp').length, goal: 1, stallMs: 90_000 });
      const 던지는뒤 = await 퀘스트진행수(game, '임프 30마리 처치');
      await verify('던지는 임프 처치 뒤 진행 차이 값이 1 으로 확인된다', 던지는뒤 - 하나뒤, 1);
      await repeatUntil(() => 가까운적공격(game, 'Imp', 5), { progress: async () => 처음 + (await 처치수()), goal: 30, stallMs: 120_000 });
    } catch (e) {
      멈춤 = e;
    }
    await verify('임프 처치마다 [임프 30마리 처치] 진행 값이 30/30 까지 갱신된다', await 퀘스트진행수(game, '임프 30마리 처치'), 30);
    if (멈춤 !== undefined) throw 멈춤;
    await 로비로(game, admin);
    const 차이 = await 퀘스트보상받기(game, '임프 30마리 처치');
    await verify('[보상 받기] 앞뒤 골드 차이 150 · 경험치 차이 200 이 확인된다', `골드 차이 ${String(차이.골드)} · 경험치 차이 ${String(차이.경험치)}`, '골드 차이 150 · 경험치 차이 200');
  });
});
