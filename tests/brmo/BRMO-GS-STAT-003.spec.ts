import { defineCase, gameLog, repeatUntil, test, verify } from '@platform/kit';

import { 계정, 계정되돌리기, 봇모두끄기 } from './helpers/game-state.helper.js';
import { 가까운적공격, 로그값, type 로그줄, 미션로그, 미션시작맞추기, 받은피해줄, 설명안되는줄 } from './helpers/mission.helper.js';
import { 기준상태로그인 } from './helpers/scene.helper.js';

export const spec = defineCase({
  tcId: 'BRMO-GS-STAT-003',
  name: '보스 임프에게 받은 피해 줄 값이 모두 14 으로 기록된다',
  platforms: ['android'],
  precondition: ['탱커 · 레벨 30 · 용비늘 갑옷 · 던전 인원 3명 · 보스 방 · 보스 임프 1마리'],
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
  await 미션시작맞추기(game, admin, { 자리: 0, 레벨: 30, 장비: ['용비늘 갑옷'], 동료: ['두 번째 플레이어', '세 번째 플레이어'], 보스방: true });
  const 로그 = await gameLog(미션로그(admin, '일반 회원'));
  await test.step('전투 망치로 보스 임프 공격', async () => {
    let 줄들: 로그줄[] = [];
    let 멈춤: unknown;
    try {
      await repeatUntil(() => 가까운적공격(game, 'ImpBoss', 5), { progress: async () => { 줄들 = await 로그.lines(); return ((받은피해줄(줄들, 'ImpBoss')).length >= 1 ? 1 : 0); }, goal: 1, stallMs: 120_000 });
    } catch (e) {
      멈춤 = e;
    }
    await verify('보스 임프에게 받은 피해 줄 값이 모두 14 으로 기록된다', 로그값(받은피해줄(줄들, 'ImpBoss').map((줄) => 줄.value), 14), 14);
    for (const 줄 of 설명안되는줄(줄들, 3)) await verify.note('설명 안 되는 줄', 줄);
    if (멈춤 !== undefined) throw 멈춤;
  });
});
