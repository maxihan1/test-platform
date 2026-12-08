import { defineCase, gameLog, repeatUntil, test, verify } from '@platform/kit';

import { GM순간이동, GM퀘스트처음, 계정, 계정되돌리기, 봇모두끄기 } from './helpers/game-state.helper.js';
import { 가까운적공격, 미션로그, 미션시작맞추기, 처치줄, 퀘스트보상받기 } from './helpers/mission.helper.js';
import { 기준상태로그인, 던전들어가기, 로비로, 장면기다리기, 창모두닫기 } from './helpers/scene.helper.js';
import { 상점창 } from './pages/shop.page.js';

export const spec = defineCase({
  tcId: 'BRMO-GS-QUEST-004',
  name: '세 퀘스트 보상 앞뒤 차이 합 값이 골드 500 · 경험치 650 으로 확인된다',
  platforms: ['android'],
  precondition: ['탱커 · 레벨 1 · 장비 없음 · 혼자 · 무적 · 퀘스트 처음'],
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
  await 미션시작맞추기(game, admin, { 자리: 0, 레벨: 1, 경험치: 0, 무적: true });
  await GM퀘스트처음(game);
  await 로비로(game, admin);
  const 로그 = await gameLog(미션로그(admin, '일반 회원'));
  await test.step('조약돌 1개 구매 · 임프 30마리 처치 · 보스 임프 처치 후 퀘스트 셋 [보상 받기]', async () => {
    let 멈춤: unknown;
    try {
      const 상점 = await 상점창.열기(game);
      await 상점.구매('조약돌');
      await 창모두닫기(game);
      await 던전들어가기(game, 0);
      await repeatUntil(() => 가까운적공격(game, 'Imp', 5), { progress: async () => 처치줄(await 로그.lines(), 'Imp').length, goal: 30, stallMs: 120_000 });
      await GM순간이동(game, 'boss');
      await repeatUntil(() => 가까운적공격(game, 'ImpBoss', 8), { progress: async () => 처치줄(await 로그.lines(), 'ImpBoss').length, goal: 1, stallMs: 180_000 });
      await 장면기다리기(game, ['CharSelect', 'PostGame'], 30_000);
      await 로비로(game, admin);
    } catch (e) {
      멈춤 = e;
    }
    if (멈춤 !== undefined) throw 멈춤;
    const 상점보상 = await 퀘스트보상받기(game, '상점에서 물건 구매');
    const 임프보상 = await 퀘스트보상받기(game, '임프 30마리 처치');
    const 보스보상 = await 퀘스트보상받기(game, '던전 보스 처치');
    await verify('세 퀘스트 보상 앞뒤 차이 합 값이 골드 500 · 경험치 650 으로 확인된다', `골드 ${String(상점보상.골드 + 임프보상.골드 + 보스보상.골드)} · 경험치 ${String(상점보상.경험치 + 임프보상.경험치 + 보스보상.경험치)}`, '골드 500 · 경험치 650');
  });
});
