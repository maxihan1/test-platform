import { defineCase, gameLog, repeatUntil, test, verify } from '@platform/kit';

import { 계정, 계정되돌리기, 봇켜기, 봇모두끄기 } from './helpers/game-state.helper.js';
import { 가까운적공격, type 로그줄, 로그값, 미션로그, 미션시작맞추기, 봇스탯, 설명안되는줄, 처치줄 } from './helpers/mission.helper.js';
import { 기준상태로그인 } from './helpers/scene.helper.js';

export const spec = defineCase({
  tcId: 'BRMO-GS-REWARD-001',
  name: '전투 망치로 임프 1마리 처치 시 접속한 두 번째 플레이어 GM stat 이 기획서 값으로 확인된다',
  platforms: ['android'],
  precondition: ['탱커 · 레벨 1 · 무적 · 던전 진행 중 접속한 두 번째 플레이어 · 파티 없음 · 임프 1마리'],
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
  await 미션시작맞추기(game, admin, { 자리: 0, 레벨: 1, 무적: true });
  const 봇 = await 봇켜기(admin, '두 번째 플레이어');
  const 로그 = await gameLog(미션로그(admin, '일반 회원'));
  await test.step('전투 망치로 임프 1마리 처치', async () => {
    let 줄들: 로그줄[] = [];
    let 멈춤: unknown;
    const 앞 = await 봇스탯(admin, 봇);
    try {
      await repeatUntil(() => 가까운적공격(game, 'Imp', 5), { progress: async () => 처치줄((줄들 = await 로그.lines()), 'Imp').length, goal: 1, stallMs: 90_000 });
    } catch (e) {
      멈춤 = e;
    }
    const 뒤 = await 봇스탯(admin, 봇);
    await verify('봇 GM stat 골드 앞뒤 차이가 3 ~ 7 사이로 확인된다', 로그값([뒤.골드 - 앞.골드], { min: 3, max: 7 }), '3 ~ 7');
    await verify('마지막 일격을 안 한 봇 GM stat 경험치 앞뒤 차이 값이 12 으로 확인된다', 뒤.경험치 - 앞.경험치, 12);
    for (const 줄 of 설명안되는줄(줄들, 2)) await verify.note('설명 안 되는 줄', 줄);
    if (멈춤 !== undefined) throw 멈춤;
  });
});
