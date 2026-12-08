import { defineCase, gameLog, repeatUntil, test, verify } from '@platform/kit';

import { 계정, 계정되돌리기, 봇모두끄기 } from './helpers/game-state.helper.js';
import { 가까운적공격, 로그값, type 로그줄, 미션로그, 미션시작맞추기, 받은피해줄, 설명안되는줄, 준피해줄, 처치줄 } from './helpers/mission.helper.js';
import { 기준상태로그인 } from './helpers/scene.helper.js';

export const spec = defineCase({
  tcId: 'BRMO-GS-FAINT-001',
  name: '탱커 · 레벨 1 · 장비 없음 · 혼자 · 임프 1마리 에서 전투 망치로 임프 1마리 처치 시 미션 로그가 기획서 값으로 기록된다',
  platforms: ['android'],
  precondition: ['탱커 · 레벨 1 · 장비 없음 · 혼자 · 임프 1마리'],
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
  await 미션시작맞추기(game, admin, { 자리: 0, 레벨: 1 });
  const 로그 = await gameLog(미션로그(admin, '일반 회원'));
  await test.step('전투 망치로 임프 1마리 처치', async () => {
    let 줄들: 로그줄[] = [];
    let 멈춤: unknown;
    try {
      await repeatUntil(() => 가까운적공격(game, 'Imp', 5), { progress: async () => { 줄들 = await 로그.lines(); return ((처치줄(줄들, 'Imp')).length >= 1 ? 1 : 0) + ((준피해줄(줄들, 'Imp')).length >= 1 ? 1 : 0) + ((받은피해줄(줄들, 'Imp')).length >= 1 ? 1 : 0); }, goal: 3, stallMs: 120_000 });
    } catch (e) {
      멈춤 = e;
    }
    await verify('임프 체력이 0 이 되자 처치 줄이 1줄 이상 기록된다', 로그값(처치줄(줄들, 'Imp').map(() => 1), 1), 1);
    await verify('내가 임프에게 준 피해 줄 값이 모두 10 으로 기록된다', 로그값(준피해줄(줄들, 'Imp').map((줄) => 줄.value), 10), 10);
    await verify('임프에게 받은 피해 줄 값이 모두 8 으로 기록된다', 로그값(받은피해줄(줄들, 'Imp').map((줄) => 줄.value), 8), 8);
    await verify('받은 피해 7.5 반올림 줄 값이 모두 8 으로 기록된다', 로그값(받은피해줄(줄들, 'Imp').map((줄) => 줄.value), 8), 8);
    await verify('처치 줄 경험치 값이 모두 12 으로 기록된다', 로그값(처치줄(줄들, 'Imp').map((줄) => 줄.exp), 12), 12);
    await verify('처치 줄 골드 값이 모두 3 ~ 7 사이로 기록된다', 로그값(처치줄(줄들, 'Imp').map((줄) => 줄.gold), { min: 3, max: 7 }), '3 ~ 7');
    for (const 줄 of 설명안되는줄(줄들, 1)) await verify.note('설명 안 되는 줄', 줄);
    if (멈춤 !== undefined) throw 멈춤;
  });
});
