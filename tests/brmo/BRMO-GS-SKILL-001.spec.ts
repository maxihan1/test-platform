import { defineCase, gameLog, repeatUntil, test, verify } from '@platform/kit';

import { GM체력, 계정, 계정되돌리기, 봇모두끄기 } from './helpers/game-state.helper.js';
import { 로그값, type 로그줄, 미션로그, 미션시작맞추기, 설명안되는줄, 치유하기, 회복줄 } from './helpers/mission.helper.js';
import { 기준상태로그인 } from './helpers/scene.helper.js';

export const spec = defineCase({
  tcId: 'BRMO-GS-SKILL-001',
  name: '마법사 · 레벨 5 · 체력 100 · 혼자 에서 치유의 손길로 내 체력 회복 1번 시 미션 로그가 기획서 값으로 기록된다',
  platforms: ['android'],
  precondition: ['마법사 · 레벨 5 · 체력 100 · 혼자'],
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
  await 미션시작맞추기(game, admin, { 자리: 4, 레벨: 5 });
  await GM체력(game, 100);
  const 로그 = await gameLog(미션로그(admin, '일반 회원'));
  await test.step('치유의 손길로 내 체력 회복 1번', async () => {
    let 줄들: 로그줄[] = [];
    let 멈춤: unknown;
    try {
      await repeatUntil(() => 치유하기(game), { progress: async () => { 줄들 = await 로그.lines(); return ((회복줄(줄들)).length >= 1 ? 1 : 0); }, goal: 1, stallMs: 120_000 });
    } catch (e) {
      멈춤 = e;
    }
    await verify('치유의 손길 회복 줄 값이 모두 250 으로 기록된다', 로그값(회복줄(줄들).map((줄) => 줄.value), 250), 250);
    await verify('회복 줄 공격 배율 보정 없음 값이 모두 250 으로 기록된다', 로그값(회복줄(줄들).map((줄) => 줄.value), 250), 250);
    for (const 줄 of 설명안되는줄(줄들, 1)) await verify.note('설명 안 되는 줄', 줄);
    if (멈춤 !== undefined) throw 멈춤;
  });
});
