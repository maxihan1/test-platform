import { defineCase, gameLog, repeatUntil, test, verify } from '@platform/kit';

import { GM읽기, 값꺼내기, 계정, 계정되돌리기, 봇모두끄기 } from './helpers/game-state.helper.js';
import { 가까운적공격, 레벨업줄, 로그값, type 로그줄, 미션로그, 미션시작맞추기, 설명안되는줄, 처치줄 } from './helpers/mission.helper.js';
import { 기준상태로그인 } from './helpers/scene.helper.js';

export const spec = defineCase({
  tcId: 'BRMO-GS-LEVEL-001',
  name: '탱커 · 레벨 1 · 경험치 95 · 장비 없음 · 혼자 · 무적 · 보스 방 · 보스 임프 1마리 에서 전투 망치로 보스 임프 처치 시 미션 로그가 기획서 값으로 기록된다',
  platforms: ['android'],
  precondition: ['탱커 · 레벨 1 · 경험치 95 · 장비 없음 · 혼자 · 무적 · 보스 방 · 보스 임프 1마리'],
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
  await 미션시작맞추기(game, admin, { 자리: 0, 레벨: 1, 경험치: 95, 무적: true, 보스방: true });
  const 로그 = await gameLog(미션로그(admin, '일반 회원'));
  await test.step('전투 망치로 보스 임프 처치', async () => {
    let 줄들: 로그줄[] = [];
    let 멈춤: unknown;
    try {
      await repeatUntil(() => 가까운적공격(game, 'ImpBoss', 8), { progress: async () => { 줄들 = await 로그.lines(); return ((처치줄(줄들, 'ImpBoss')).length >= 1 ? 1 : 0) + ((레벨업줄(줄들)).length >= 2 ? 1 : 0); }, goal: 2, stallMs: 120_000 });
    } catch (e) {
      멈춤 = e;
    }
    await verify('보스 처치 줄 경험치 값이 모두 300 으로 기록된다', 로그값(처치줄(줄들, 'ImpBoss').map((줄) => 줄.exp), 300), 300);
    await verify('보스 처치 줄 골드 값이 모두 200 으로 기록된다', 로그값(처치줄(줄들, 'ImpBoss').map((줄) => 줄.gold), 200), 200);
    await verify('보스 처치 뒤 레벨 업 줄이 2줄 이상 기록된다', 로그값(레벨업줄(줄들).map(() => 1), 1, 2), 1);
    const 끝스탯 = await GM읽기(game, 'stat');
    await verify('레벨 업 뒤 GM stat 값이 레벨 3 · 경험치 13 으로 확인된다', `레벨 ${String(값꺼내기(끝스탯, '레벨'))} · 경험치 ${String(값꺼내기(끝스탯, '경험치'))}`, '레벨 3 · 경험치 13');
    for (const 줄 of 설명안되는줄(줄들, 1)) await verify.note('설명 안 되는 줄', 줄);
    if (멈춤 !== undefined) throw 멈춤;
  });
});
