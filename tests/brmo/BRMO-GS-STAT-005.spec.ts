import { defineCase, gameLog, repeatUntil, test, verify } from '@platform/kit';

import { 계정, 계정되돌리기, 봇모두끄기 } from './helpers/game-state.helper.js';
import { 로그값, type 로그줄, 미션로그, 미션시작맞추기, 설명안되는줄, 준피해줄, 질주하기 } from './helpers/mission.helper.js';
import { 기준상태로그인 } from './helpers/scene.helper.js';

export const spec = defineCase({
  tcId: 'BRMO-GS-STAT-005',
  name: '질주 공격으로 임프에게 준 피해 줄 값이 모두 44 으로 기록된다',
  platforms: ['android'],
  precondition: ['도적 · 레벨 10 · 룬 새김 도끼 · 혼자 · 무적 · 임프 1마리'],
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
  await 미션시작맞추기(game, admin, { 자리: 6, 레벨: 10, 장비: ['룬 새김 도끼'], 무적: true });
  const 로그 = await gameLog(미션로그(admin, '일반 회원'));
  await test.step('질주 공격으로 임프 공격', async () => {
    let 줄들: 로그줄[] = [];
    let 멈춤: unknown;
    try {
      await repeatUntil(() => 질주하기(game), { progress: async () => { 줄들 = await 로그.lines(); return ((준피해줄(줄들, 'Imp').filter((줄) => 줄.skill?.includes('질주') === true)).length >= 1 ? 1 : 0); }, goal: 1, stallMs: 120_000 });
    } catch (e) {
      멈춤 = e;
    }
    await verify('질주 공격으로 임프에게 준 피해 줄 값이 모두 44 으로 기록된다', 로그값(준피해줄(줄들, 'Imp').filter((줄) => 줄.skill?.includes('질주') === true).map((줄) => 줄.value), 44), 44);
    for (const 줄 of 설명안되는줄(줄들, 1)) await verify.note('설명 안 되는 줄', 줄);
    if (멈춤 !== undefined) throw 멈춤;
  });
});
