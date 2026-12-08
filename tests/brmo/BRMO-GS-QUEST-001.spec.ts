import { defineCase, test, verify } from '@platform/kit';

import { HUD부품 } from './components/hud.component.js';
import { GM골드, GM레벨, GM퀘스트처음, 계정, 계정되돌리기, 봇모두끄기 } from './helpers/game-state.helper.js';
import { 장비받아끼기, 퀘스트보상받기 } from './helpers/mission.helper.js';
import { 기준상태로그인, 로비로, 창모두닫기 } from './helpers/scene.helper.js';
import { 퀘스트창 } from './pages/quest.page.js';
import { 상점창 } from './pages/shop.page.js';

export const spec = defineCase({
  tcId: 'BRMO-GS-QUEST-001',
  name: '상점에서 조약돌 1개 구매 후 퀘스트 창 [보상 받기] 시 미션 로그가 기획서 값으로 기록된다',
  platforms: ['android'],
  precondition: ['탱커 · 레벨 1 · 경험치 0 · 골드 200 · 행운의 반지 · 퀘스트 처음 · 로비'],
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
  await 로비로(game, admin);
  await 장비받아끼기(game, admin, '행운의 반지');
  await GM퀘스트처음(game);
  await GM레벨(game, 1);
  await GM골드(game, 200);
  const hud = new HUD부품(game);
  await test.step('상점에서 조약돌 1개 구매 후 퀘스트 창 [보상 받기]', async () => {
    await verify('로비 상단 바 골드가 200 G 로 노출된다', await hud.골드글기다리기('200 G'), '200 G', { blocker: true });
    const 상점 = await 상점창.열기(game);
    await 상점.구매('조약돌');
    const 알림 = await hud.알림기다리기('퀘스트 완료: 상점에서 물건 구매', 10_000);
    await verify('구매 직후 "퀘스트 완료: 상점에서 물건 구매 — 퀘스트 창에서 보상을 받으세요" 알림이 노출된다', 알림, '퀘스트 완료: 상점에서 물건 구매 — 퀘스트 창에서 보상을 받으세요');
    await 창모두닫기(game);
    const 창 = await 퀘스트창.열기(game);
    await verify('구매 뒤 [상점에서 물건 구매] 진행 값이 1/1 으로 확인된다', await 창.진행글기다리기('상점에서 물건 구매', '1/1'), '1/1');
    const 차이 = await 퀘스트보상받기(game, '상점에서 물건 구매');
    await verify('[보상 받기] 앞뒤 골드 차이 값이 50 으로 확인된다', 차이.골드, 50);
    await verify('행운의 반지 낀 채 받은 보상 골드 앞뒤 차이 값이 50 으로 확인된다', 차이.골드, 50);
    await verify('골드 획득 효과가 안 붙은 보상 골드 앞뒤 차이 값이 50 으로 확인된다', 차이.골드, 50);
    await verify('[보상 받기] 앞뒤 경험치 차이 값이 50 으로 확인된다', 차이.경험치, 50);
  });
});
