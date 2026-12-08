import { defineCase, gameLog, repeatUntil, test, verify } from '@platform/kit';

import { 계정, 계정되돌리기, 봇모두끄기 } from './helpers/game-state.helper.js';
import { 가까운적공격, 로그값, type 로그줄, 미션로그, 미션시작맞추기, 받은피해줄, 설명안되는줄 } from './helpers/mission.helper.js';
import { 기준상태로그인 } from './helpers/scene.helper.js';

export const spec = defineCase({
  tcId: 'BRMO-GS-STAT-002',
  name: '탱커 · 레벨 5 · 사슬 갑옷 · 던전 인원 3명 · 임프 1마리 에서 전투 망치로 임프 1마리 처치 시 미션 로그가 기획서 값으로 기록된다',
  platforms: ['android'],
  precondition: ['탱커 · 레벨 5 · 사슬 갑옷 · 던전 인원 3명 · 임프 1마리'],
  params: null,
  expected: null,
});

test(spec, async ({ game, admin }) => {
  await test.cleanup('봇을 끄고 쓴 계정을 기준 상태로 되돌린다', async () => {
    await 봇모두끄기(admin);
    await 계정되돌리기(admin, '일반 회원', 'base');
    await 계정되돌리기(admin, '두 번째 플레이어', 'base');
    await 계정되돌리기(admin, '세 번째 플레이어', 'base');
  });
  const 회원 = 계정('일반 회원');
  await 기준상태로그인(game, admin, 회원.아이디, 회원.비밀번호);
  await 미션시작맞추기(game, admin, { 자리: 0, 레벨: 5, 장비: ['사슬 갑옷'], 동료: ['두 번째 플레이어', '세 번째 플레이어'] });
  const 로그 = await gameLog(미션로그(admin, '일반 회원'));
  await test.step('전투 망치로 임프 1마리 처치', async () => {
    let 줄들: 로그줄[] = [];
    let 멈춤: unknown;
    try {
      await repeatUntil(() => 가까운적공격(game, 'Imp', 5), { progress: async () => { 줄들 = await 로그.lines(); return ((받은피해줄(줄들, 'Imp')).length >= 1 ? 1 : 0); }, goal: 1, stallMs: 120_000 });
    } catch (e) {
      멈춤 = e;
    }
    await verify('임프에게 받은 피해 줄 값이 모두 12 으로 기록된다', 로그값(받은피해줄(줄들, 'Imp').map((줄) => 줄.value), 12), 12);
    await verify('받은 피해 12.15 방어율 반올림 줄 값이 모두 12 으로 기록된다', 로그값(받은피해줄(줄들, 'Imp').map((줄) => 줄.value), 12), 12);
    for (const 줄 of 설명안되는줄(줄들, 3)) await verify.note('설명 안 되는 줄', 줄);
    if (멈춤 !== undefined) throw 멈춤;
  });
});
