import { defineCase, gameLog, repeatUntil, test, verify } from '@platform/kit';

import { 계정, 계정되돌리기, 봇모두끄기 } from './helpers/game-state.helper.js';
import { 가까운적공격, 로그값, type 로그줄, 미션로그, 미션시작맞추기, 설명안되는줄, 준피해줄 } from './helpers/mission.helper.js';
import { 기준상태로그인 } from './helpers/scene.helper.js';

export const spec = defineCase({
  tcId: 'BRMO-GS-DMG-004',
  name: '탱커 · 레벨 1 · 장비 없음 · 혼자 · 무적 · 보스 방 · 기절한 보스 임프 에서 기절한 보스 임프에게 전투 망치 1번 시 미션 로그가 기획서 값으로 기록된다',
  platforms: ['android'],
  precondition: ['탱커 · 레벨 1 · 장비 없음 · 혼자 · 무적 · 보스 방 · 기절한 보스 임프'],
  held: '보류 — 보스 임프를 기절시킨 상태를 만들 길 없음(다른 칸: 기절을 알리는 칸 이름을 기록에서 못 찾음 · 행동 뒤 결과: 기절은 보스가 돌진하다 벽에 부딪칠 때만 생겨 조작으로 선택할 수 없음 · 같은 순간 계산: 미션 로그 hit 줄에 기절 여부 칸이 없음 · 다른 장면: 보스 임프는 보스 방에만 있음)',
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
  await 미션시작맞추기(game, admin, { 자리: 0, 레벨: 1, 무적: true, 보스방: true });
  const 로그 = await gameLog(미션로그(admin, '일반 회원'));
  await test.step('기절한 보스 임프에게 전투 망치 1번', async () => {
    let 줄들: 로그줄[] = [];
    let 멈춤: unknown;
    try {
      await repeatUntil(() => 가까운적공격(game, 'ImpBoss', 5), { progress: async () => { 줄들 = await 로그.lines(); return ((준피해줄(줄들, 'ImpBoss')).length >= 1 ? 1 : 0); }, goal: 1, stallMs: 120_000 });
    } catch (e) {
      멈춤 = e;
    }
    await verify('기절한 보스 임프에게 준 피해 줄 값이 모두 20 으로 기록된다', 로그값(준피해줄(줄들, 'ImpBoss').map((줄) => 줄.value), 20), 20);
    await verify('기절 배율 2 와 공격 배율 1.00 을 곱한 준 피해 줄 값이 모두 20 으로 기록된다', 로그값(준피해줄(줄들, 'ImpBoss').map((줄) => 줄.value), 20), 20);
    for (const 줄 of 설명안되는줄(줄들, 1)) await verify.note('설명 안 되는 줄', 줄);
    if (멈춤 !== undefined) throw 멈춤;
  });
});
