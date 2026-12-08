import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA우편회수, 계정되돌리기, 우편지급 } from './helpers/game-state.helper.js';
import { 기준상태로그인, 로비로 } from './helpers/scene.helper.js';
import { 가방창 } from './pages/bag.page.js';
import { 우편함창 } from './pages/mail.page.js';
import { 상점창 } from './pages/shop.page.js';

const 우편제목 = '[QA] TP055 녹슨 단검 25개';

const 하나팔기 = defineCase({
  tcId: 'BRMO-FN-BAG-017',
  name: '[가방] 창 [체력 물약] 줄 판매 버튼 선택 시 [체력 물약] 줄이 "x2" 로 1개만 줄어든다',
  platforms: ['android'],
  precondition: ['로비 화면 · 체력 물약 3개 보유 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 칸제한없음 = defineCase({
  tcId: 'BRMO-FN-BAG-001',
  name: '로비 화면 상점에서 조약돌 1개 구매 후 가방 진입 시 가방 목록에 26줄이 모두 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 녹슨 단검 25개 지급 우편 받음 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-055',
  name: '로비 가방에서 물약 묶음을 하나씩 팔아 가방을 비우고, 무기를 많이 받아 칸 수 제한이 없는지 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [하나팔기, 칸제한없음],
});

test(procedure, async ({ game, admin, params }) => {
  const 아이디 = params.loginId ?? '';
  const 비밀번호 = params.loginPassword ?? '';

  await test.cleanup('안 받은 QA 우편 회수 · 일반 회원 계정 기준 상태로 되돌리기', async () => {
    await QA우편회수(admin);
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('기준 상태 일반 회원 로그인 후 로비 화면 진입', async () => {
    await 기준상태로그인(game, admin, 아이디, 비밀번호);
    await 로비로(game, admin);
  });

  await test.case(하나팔기, async () => {
    await test.step('[체력 물약] 줄 판매 버튼 선택', async () => {
      const 가방 = await 가방창.열기(game);
      await verify('가방에 체력 물약이 3개 표시된다', await 가방.개수('체력 물약'), 3, { blocker: true });
      await 가방.판매('체력 물약');
      await verify('[체력 물약] 줄이 "x2" 로 1개만 줄어든다', (await 가방.이름줄들('체력 물약'))[0]?.묶음수 ?? null, 2);
    });
  });

  await test.case(칸제한없음, async () => {
    await test.step('가방을 비운 뒤 녹슨 단검 25개 지급 우편 받기', async () => {
      const 비우기 = await 가방창.열기(game);
      while ((await 비우기.개수('체력 물약')) > 0) await 비우기.판매('체력 물약');
      await 우편지급(admin, '일반 회원', {
        제목: 우편제목,
        아이템: [{ itemName: '녹슨 단검', quantity: 25 }],
      });
      const 우편함 = await 우편함창.열기(game);
      await 우편함.줄기다리기(우편제목);
      await 우편함.받기(우편제목);
      const 가방 = await 가방창.열기(game);
      await verify('가방에 녹슨 단검이 25개 표시된다', await 가방.개수기다리기('녹슨 단검', 25, 15_000), 25, { blocker: true });
    });
    await test.step('상점에서 조약돌 1개 구매 후 가방 진입', async () => {
      const 상점 = await 상점창.열기(game);
      await 상점.구매('조약돌');
      const 가방 = await 가방창.열기(game);
      await 가방.개수기다리기('조약돌', 1);
      await verify('가방 목록에 26줄이 모두 표시된다', await 가방.줄수(), 26);
    });
  });
});
