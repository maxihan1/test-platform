import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD상단바 } from './components/hud-window.component.js';
import { 내장비글, 누적경험치, 새알림띠기다리기, 알림들, 장비갖춰두기, 퀘스트보상받기, 퀘스트진행, 퀘스트진행글들, 골드바뀔때까지 } from './helpers/dungeon.helper.js';
import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { GM골드, GM레벨, GM상태, GM퀘스트처음 } from './helpers/gm.helper.js';
import { 로비로 } from './helpers/play.helper.js';
import { 상점창 } from './pages/shop.page.js';

export const spec = defineCase({
  tcId: 'BRMO-GS-QUEST-001',
  name: 'BRMO-REQ-313 구매 직후 상점에서 물건 구매 이름이 든 "퀘스트 완료: — 퀘스트 창에서 보상을 받으세요" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['레벨 1 · 골드 600 · 행운의 반지 · 일일 퀘스트 처음'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ game, admin, params }) => {
  const 나 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 계정을 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [나]);
  });

  let 앞진행 = 0;

  await test.step('시작 조건 맞추기', async () => {
    await 로비로(game, admin, 나.아이디, 나.비밀번호);
    await 장비갖춰두기(game, admin, 나.아이디, [['행운의 반지', '장신구']]);
    await GM레벨(game, 1);
    await GM골드(game, 600);
    await GM퀘스트처음(game);
    const 상태 = await GM상태(game);
    const 퀘스트 = await 퀘스트진행글들(game);
    const 처음 = 퀘스트.split(' · ').every((글) => 글.startsWith('0/')) ? '일일 퀘스트 처음' : `일일 퀘스트 ${퀘스트}`;
    await verify('레벨 1 · 골드 600 · 행운의 반지 · 일일 퀘스트 처음', `레벨 ${상태['레벨'] ?? ''} · 골드 ${상태['골드'] ?? ''} · ${await 내장비글(game)} · ${처음}`, '레벨 1 · 골드 600 · 행운의 반지 · 일일 퀘스트 처음', { blocker: true });
    앞진행 = await 퀘스트진행(game, '상점에서 물건 구매');
  });

  await test.step('상점에서 "조약돌" 1개 구매 후 퀘스트 [보상 받기] 버튼 선택', async () => {
    const 바 = new HUD상단바(game);
    const 앞알림 = await 알림들(game);
    const 상점 = await 상점창.열기(game);
    await 상점.구매('조약돌');
    const 완료알림 = await 새알림띠기다리기(game, 앞알림, '퀘스트 완료', 10);
    await 상점.닫기();
    const 진행 = await 퀘스트진행(game, '상점에서 물건 구매');
    const 앞골드 = await 바.골드();
    const 앞누적 = 누적경험치(await GM상태(game));
    const 앞알림2 = await 알림들(game);
    await 퀘스트보상받기(game, '상점에서 물건 구매');
    const 받음알림 = await 새알림띠기다리기(game, 앞알림2, '보상 받음', 10);
    const 뒤골드 = await 골드바뀔때까지(game, 앞골드, 10);
    const 뒤누적 = 누적경험치(await GM상태(game));
    await verify('BRMO-REQ-313 구매 직후 상점에서 물건 구매 이름이 든 "퀘스트 완료: — 퀘스트 창에서 보상을 받으세요" 알림이 노출된다', 완료알림, '퀘스트 완료: 상점에서 물건 구매 — 퀘스트 창에서 보상을 받으세요');
    await verify('BRMO-REQ-322 "상점에서 물건 구매" 진행이 1 오른다', 진행 - 앞진행, 1);
    await verify('BRMO-REQ-514 보상 받기 앞뒤 골드 차이가 50 이다', 뒤골드 - 앞골드, 50);
    await verify('BRMO-REQ-514 보상 받기 앞뒤 경험치 차이가 50 이다', 뒤누적 - 앞누적, 50);
    await verify('BRMO-REQ-315 "보상 받음 + 골드 · + 경험치" 알림이 노출된다', 받음알림, '보상 받음 +50 골드 · +50 경험치');
    await verify('BRMO-REQ-317 행운의 반지를 낀 채 받은 퀘스트 보상 골드에 장비 배율이 붙지 않는다', 뒤골드 - 앞골드, 50);
  });
});
