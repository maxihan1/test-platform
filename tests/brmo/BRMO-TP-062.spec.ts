import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD알림 } from './components/hud-window.component.js';
import { 가방개수맞추기, 가방속개수, 전리품고정풀기 } from './helpers/items.helper.js';
import { 바뀔때까지, 새알림기다리기 } from './helpers/wait.helper.js';
import { 계정꺼내기, 기준으로되돌리기, 접속읽기 } from './helpers/game-state.helper.js';
import { GM골드, GM모두처치, GM상태, GM전리품, GM체력, GM표, 열린창모두닫기 } from './helpers/gm.helper.js';
import { 던전들어가기, 로비로, 지금장면 } from './helpers/play.helper.js';
import { 가방창 } from './pages/bag.page.js';
import { 던전화면 } from './pages/dungeon.page.js';

const 계정칸 = z.object({
  loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
  loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
});

const 쓰고가방 = defineCase({
  tcId: 'BRMO-FN-POTION-006',
  name: '던전 [물약] 버튼 선택 후 가방 창 진입 시 가방 "체력 물약"이 1개 줄어 표시된다',
  platforms: ['android'],
  precondition: ['체력 300 탱커 던전 단독 진입 상태'],
  elements: ['item:체력 물약'],
  params: 계정칸,
  expected: null,
});

const 쓰고알림 = defineCase({
  tcId: 'BRMO-FN-POTION-007',
  name: '던전 [물약] 버튼 선택 후 알림 읽기 시 "체력 물약 사용" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['체력 300 탱커 던전 단독 진입 상태'],
  elements: ['item:체력 물약'],
  params: null,
  expected: null,
});

const 절반회복 = defineCase({
  tcId: 'BRMO-FN-POTION-001',
  name: '던전 [물약] 버튼 선택 시 체력이 직업 기본 체력의 절반만큼 회복되어 표시된다',
  platforms: ['android'],
  precondition: ['체력 300 탱커 던전 단독 진입 상태'],
  elements: ['item:체력 물약'],
  params: null,
  expected: null,
});

const 최대넘지않음 = defineCase({
  tcId: 'BRMO-FN-POTION-002',
  name: '던전 체력 1000 에서 [물약] 버튼 선택 시 체력이 기본 체력을 넘지 않게 표시된다',
  platforms: ['android'],
  precondition: ['체력 1000 탱커 던전 단독 진입 상태'],
  elements: ['item:체력 물약'],
  params: null,
  expected: null,
});

const 가방사용 = defineCase({
  tcId: 'BRMO-FN-POTION-004',
  name: '던전에서 가방 "체력 물약" 줄 [사용] 버튼 선택 시 체력이 사용 전보다 회복되어 표시된다',
  platforms: ['android'],
  precondition: ['체력 300 탱커 던전 단독 진입 상태'],
  elements: ['item:체력 물약'],
  params: null,
  expected: null,
});

const 두번연달아 = defineCase({
  tcId: 'BRMO-FN-POTION-005',
  name: '던전 [물약] 버튼 두 번 연달아 선택 시 두 번째 물약도 대기 없이 회복되어 기본 체력으로 표시된다',
  platforms: ['android'],
  precondition: ['체력 100 탱커 던전 단독 진입 상태'],
  elements: ['item:체력 물약'],
  params: null,
  expected: null,
});

const 물약없음 = defineCase({
  tcId: 'BRMO-FN-POTION-010',
  name: '던전 물약 없이 [물약] 버튼 선택 시 "체력 물약이 없습니다" 오류 알림이 노출된다',
  platforms: ['android'],
  precondition: ['체력 물약 0개 던전 단독 진입 상태'],
  techniques: ['동등 분할'],
  elements: ['item:체력 물약'],
  params: null,
  expected: null,
});

const 버튼숫자 = defineCase({
  tcId: 'BRMO-FN-POTION-003',
  name: '던전 [물약] 버튼 선택 후 물약 수 읽기 시 [물약] 버튼 숫자가 1 줄어 표시된다',
  platforms: ['android'],
  precondition: ['체력 300 탱커 던전 단독 진입 상태'],
  elements: ['item:체력 물약'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-062',
  name: '체력 물약 — 던전에서 차례로 해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [쓰고가방, 쓰고알림, 절반회복, 최대넘지않음, 가방사용, 두번연달아, 물약없음, 버튼숫자],
});

test(procedure, async ({ game, admin, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 알림 = new HUD알림(game);

  const 체력맞추기 = async (체력: number): Promise<string> => {
    await GM골드(game, 1000);
    await 가방개수맞추기(game, '체력 물약', 3);
    await GM체력(game, 체력);
    if ((await 접속읽기(admin)).players.length !== 1) throw new Error('던전에 다른 접속자가 있다 — 단독 진입이 아니다');
    return (await GM상태(game))['체력'] ?? '';
  };

  const 다시맞추기 = async (체력: number): Promise<void> => {
    await GM모두처치(game);
    await GM체력(game, 체력);
  };

  const 물약단추쓰기 = async (): Promise<던전화면> => {
    const 던전 = await 던전화면.열기(game);
    await 열린창모두닫기(game);
    const 앞 = await 던전.물약버튼글();
    await 던전.물약누르기();
    await 바뀔때까지(() => 던전.물약버튼글(), 앞);
    return 던전;
  };

  await test.cleanup('전리품 고정을 풀고 봇 · 점검 · QA 공지를 치운 뒤 일반 회원을 기준 상태로 되돌린다', async () => {
    await 전리품고정풀기(game);
    await 기준으로되돌리기(admin, [회원]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 회원.아이디, 회원.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.step('탱커로 던전 진입', async () => {
    await 던전들어가기(game, 0);
    await GM전리품(game, 'none');
    await GM모두처치(game);
    await verify('던전 화면이 표시된다', await 지금장면(game), '던전', { blocker: true });
  });

  await test.case(쓰고가방, async () => {
    await test.step('[물약] 버튼 선택 후 가방 창 진입', async () => {
      await verify('체력 300 탱커 던전 단독 진입 상태', await 체력맞추기(300), '300/1200', { blocker: true });
      const 앞 = (await (await 가방창.열기(game)).줄글('체력 물약')).개수 ?? 1;
      await 다시맞추기(300);
      await 물약단추쓰기();
      const 가방 = await 가방창.열기(game);
      await verify('가방 "체력 물약"이 1개 줄어 표시된다', (await 가방.줄글('체력 물약')).개수 ?? 1, 앞 - 1);
    });
  });

  await test.case(쓰고알림, async () => {
    await test.step('[물약] 버튼 선택 후 알림 읽기', async () => {
      await verify('체력 300 탱커 던전 단독 진입 상태', await 체력맞추기(300), '300/1200', { blocker: true });
      await 다시맞추기(300);
      const 던전 = await 던전화면.열기(game);
      const 앞알림 = await 알림.알림글들();
      await 던전.물약누르기();
      await verify('"체력 물약 사용" 알림이 노출된다', await 새알림기다리기(game, 앞알림, '체력 물약'), '체력 물약 사용');
    });
  });

  await test.case(절반회복, async () => {
    await test.step('던전 [물약] 버튼 선택', async () => {
      await verify('체력 300 탱커 던전 단독 진입 상태', await 체력맞추기(300), '300/1200', { blocker: true });
      await 다시맞추기(300);
      const 던전 = await 던전화면.열기(game);
      const 앞 = await 던전.내체력막대값();
      await 던전.물약누르기();
      await verify('체력이 직업 기본 체력의 절반만큼 회복되어 표시된다', await 바뀔때까지(() => 던전.내체력막대값(), 앞), 900);
    });
  });

  await test.case(최대넘지않음, async () => {
    await test.step('체력 1000 에서 [물약] 버튼 선택', async () => {
      await verify('체력 1000 탱커 던전 단독 진입 상태', await 체력맞추기(1000), '1000/1200', { blocker: true });
      await 다시맞추기(1000);
      const 던전 = await 던전화면.열기(game);
      const 앞 = await 던전.내체력막대값();
      await 던전.물약누르기();
      await verify('체력이 기본 체력을 넘지 않게 표시된다', await 바뀔때까지(() => 던전.내체력막대값(), 앞), 1200);
    });
  });

  await test.case(가방사용, async () => {
    await test.step('던전에서 가방 "체력 물약" 줄 [사용] 버튼 선택', async () => {
      await verify('체력 300 탱커 던전 단독 진입 상태', await 체력맞추기(300), '300/1200', { blocker: true });
      await 다시맞추기(300);
      const 던전 = await 던전화면.열기(game);
      const 가방 = await 가방창.열기(game);
      const 앞 = await 던전.내체력막대값();
      await 가방.사용('체력 물약');
      await verify('체력이 사용 전보다 회복되어 표시된다', await 바뀔때까지(() => 던전.내체력막대값(), 앞), 900);
    });
  });

  await test.case(두번연달아, async () => {
    await test.step('[물약] 버튼 두 번 연달아 선택', async () => {
      await verify('체력 100 탱커 던전 단독 진입 상태', await 체력맞추기(100), '100/1200', { blocker: true });
      await 다시맞추기(100);
      const 던전 = await 던전화면.열기(game);
      const 앞글 = await 던전.물약버튼글();
      await 던전.물약누르기();
      await 던전.물약누르기();
      const 한번 = await 바뀔때까지(() => 던전.물약버튼글(), 앞글);
      await 바뀔때까지(() => 던전.물약버튼글(), 한번, 5);
      const 중간 = await 바뀔때까지(() => 던전.내체력막대값(), 100);
      await verify('두 번째 물약도 대기 없이 회복되어 기본 체력으로 표시된다', await 바뀔때까지(() => 던전.내체력막대값(), 중간, 3), 1200);
    });
  });

  await test.case(물약없음, async () => {
    await test.step('물약 없이 [물약] 버튼 선택', async () => {
      await 가방개수맞추기(game, '체력 물약', 0);
      const 장면 = await verify('던전 화면이 표시된다', await 지금장면(game), '던전', { blocker: true });
      const 물약 = await verify('서버 가방에 "체력 물약"이 0개 표시된다', 가방속개수(await GM표(game, 'bag'), '체력 물약'), 0, { blocker: true });
      await verify('체력 물약 0개 던전 단독 진입 상태', 장면 && 물약, true, { blocker: true });
      const 던전 = await 던전화면.열기(game);
      const 앞알림 = await 알림.알림글들();
      await 던전.물약누르기();
      await verify('"체력 물약이 없습니다" 오류 알림이 노출된다', await 새알림기다리기(game, 앞알림, '없습니다'), '체력 물약이 없습니다');
    });
  });

  await test.case(버튼숫자, async () => {
    await test.step('던전 [물약] 버튼 선택 후 물약 수 읽기', async () => {
      await verify('체력 300 탱커 던전 단독 진입 상태', await 체력맞추기(300), '300/1200', { blocker: true });
      await 다시맞추기(300);
      const 던전 = await 던전화면.열기(game);
      const 앞 = await 던전.물약버튼글();
      const 앞수 = Number(/(\d+)/.exec(앞)?.[1] ?? 'NaN');
      await 던전.물약누르기();
      await verify('[물약] 버튼 숫자가 1 줄어 표시된다', await 바뀔때까지(() => 던전.물약버튼글(), 앞), `물약 ${String(앞수 - 1)}`);
    });
  });
});
