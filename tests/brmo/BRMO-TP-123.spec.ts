import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { GM레벨, GM상태, GM표 } from './helpers/gm.helper.js';
import { 가방속개수, 우편받아두기 } from './helpers/items.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 가방창 } from './pages/bag.page.js';

const 골드배율 = defineCase({
  tcId: 'BRMO-FN-STAT-003',
  name: '로비 장신구 없이 "/gm stat" 입력 후 골드배율 읽기 시 골드 배율이 1 로 표시된다',
  platforms: ['android'],
  precondition: ['장신구 없음 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 경험치배율 = defineCase({
  tcId: 'BRMO-FN-STAT-004',
  name: '로비 장신구 없이 "/gm stat" 입력 후 경험치배율 읽기 시 경험치 배율이 1 로 표시된다',
  platforms: ['android'],
  precondition: ['장신구 없음 상태'],
  params: null,
  expected: null,
});

const 불꽃의검배율 = defineCase({
  tcId: 'BRMO-FN-STAT-001',
  name: '로비 레벨 30 에서 "불꽃의 검" 장착 후 "/gm stat" 입력 시 공격 배율이 2.17 로 표시된다',
  platforms: ['android'],
  precondition: ['레벨 30 · 가방에 "불꽃의 검" 보유 상태'],
  elements: ['item:불꽃의 검', 'level:30'],
  params: null,
  expected: null,
});

const 사슬갑옷방어 = defineCase({
  tcId: 'BRMO-FN-STAT-002',
  name: '로비 레벨 5 에서 "사슬 갑옷" 장착 후 "/gm stat" 입력 시 방어율이 0.01 × (레벨 − 1) + 장착 장비 받는 피해 감소 합으로 표시된다',
  platforms: ['android'],
  precondition: ['레벨 5 · 가방에 "사슬 갑옷" 보유 상태'],
  elements: ['item:사슬 갑옷', 'level:5'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-123',
  name: '공격 · 방어 공식 — 로비에서 차례로 해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [골드배율, 경험치배율, 불꽃의검배율, 사슬갑옷방어],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원을 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [일반]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  const 장신구있나 = async (): Promise<boolean> => {
    const 가방 = await 가방창.열기(game);
    const 있음 = (await 가방.장착칸('장신구')).단추들.includes('해제');
    await 가방.닫기();
    return 있음;
  };

  const 받아서보유 = async (레벨: number, 아이템: string): Promise<string> => {
    await GM레벨(game, 레벨);
    const 제목 = `QA TP123 ${아이템}`;
    await 우편받아두기(game, admin, 일반.아이디, 제목, [{ itemName: 아이템, quantity: 1 }]);
    return `레벨 ${(await GM상태(game))['레벨'] ?? ''} · ${아이템} ${String(가방속개수(await GM표(game, 'bag'), 아이템))}개`;
  };

  const 장착하기 = async (아이템: string): Promise<void> => {
    const 가방 = await 가방창.열기(game);
    await 가방.장착(아이템);
    await 가방.닫기();
  };

  await test.case(골드배율, async () => {
    await test.step('장신구 없이 "/gm stat" 입력 후 골드배율 읽기', async () => {
      await verify('장신구 없음 상태', await 장신구있나(), false, { blocker: true });
      await verify('골드 배율이 1 로 표시된다', (await GM상태(game))['골드배율'] ?? null, '1');
    });
  });

  await test.case(경험치배율, async () => {
    await test.step('장신구 없이 "/gm stat" 입력 후 경험치배율 읽기', async () => {
      await verify('장신구 없음 상태', await 장신구있나(), false, { blocker: true });
      await verify('경험치 배율이 1 로 표시된다', (await GM상태(game))['경험치배율'] ?? null, '1');
    });
  });

  await test.case(불꽃의검배율, async () => {
    await test.step('레벨 30 에서 "불꽃의 검" 장착 후 "/gm stat" 입력', async () => {
      await verify('레벨 30 · 가방에 "불꽃의 검" 보유 상태', await 받아서보유(30, '불꽃의 검'), '레벨 30 · 불꽃의 검 1개', { blocker: true });
      await 장착하기('불꽃의 검');
      await verify('공격 배율이 2.17 로 표시된다', (await GM상태(game))['공격배율'] ?? null, '2.17');
    });
  });

  await test.case(사슬갑옷방어, async () => {
    await test.step('레벨 5 에서 "사슬 갑옷" 장착 후 "/gm stat" 입력', async () => {
      await verify('레벨 5 · 가방에 "사슬 갑옷" 보유 상태', await 받아서보유(5, '사슬 갑옷'), '레벨 5 · 사슬 갑옷 1개', { blocker: true });
      await 장착하기('사슬 갑옷');
      await verify('방어율이 0.01 × (레벨 − 1) + 장착 장비 받는 피해 감소 합으로 표시된다', (await GM상태(game))['방어율'] ?? null, '0.19');
    });
  });
});
