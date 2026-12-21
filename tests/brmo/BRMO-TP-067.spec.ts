import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD상단바, HUD알림 } from './components/hud-window.component.js';
import { 새알림기다리기 } from './helpers/wait.helper.js';
import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { GM골드, GM상태, 열린창모두닫기 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 상점창 } from './pages/shop.page.js';

const 부족알림 = defineCase({
  tcId: 'BRMO-FN-SHOP-010',
  name: '골드 100 에서 "룬 새김 도끼" 줄 [구매] 버튼 선택 시 "골드가 부족합니다" 오류 알림이 노출된다',
  platforms: ['android'],
  precondition: ['골드 100 상태'],
  techniques: ['동등 분할'],
  elements: ['item:룬 새김 도끼'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 상점제목 = defineCase({
  tcId: 'BRMO-FN-SHOP-013',
  name: '로비 [상점] 메뉴 선택 시 상점 창 제목이 "상점" 으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 끝줄끌기 = defineCase({
  tcId: 'BRMO-FN-SHOP-016',
  name: '상점 목록을 위로 끌기 시 상점 목록 마지막 줄이 보이게 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['item:조약돌'],
  params: null,
  expected: null,
});

const 구매알림 = defineCase({
  tcId: 'BRMO-FN-SHOP-009',
  name: '"녹슨 단검" 구매 후 알림 읽기 시 "녹슨 단검 1개 구매" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['골드 600 상태'],
  elements: ['item:녹슨 단검'],
  params: null,
  expected: null,
});

const 단검줄 = defineCase({
  tcId: 'BRMO-FN-SHOP-015',
  name: '상점 "녹슨 단검" 줄 읽기 시 "녹슨 단검" 줄에 이름 · 설명 · "80 G" · [구매] 가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['item:녹슨 단검'],
  params: null,
  expected: null,
});

const 아홉줄글 = defineCase({
  tcId: 'BRMO-FN-SHOP-018',
  name: '상점 9종 설명 · 가격 글 읽기 시 상점 9종 줄이 설명 · 가격 글과 함께 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['item:상점 목록'],
  params: null,
  expected: null,
});

const 거절골드 = defineCase({
  tcId: 'BRMO-FN-SHOP-020',
  name: '골드 100 에서 "룬 새김 도끼" [구매] 후 골드 읽기 시 골드가 100 G 그대로 표시된다',
  platforms: ['android'],
  precondition: ['골드 100 상태'],
  techniques: ['동등 분할'],
  elements: ['item:룬 새김 도끼'],
  params: null,
  expected: null,
});

const 딱맞게알림 = defineCase({
  tcId: 'BRMO-FN-SHOP-019',
  name: '골드 80 에서 "녹슨 단검" [구매] 버튼 한 번 선택 시 "녹슨 단검 1개 구매" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['골드 80 상태'],
  elements: ['item:녹슨 단검'],
  params: null,
  expected: null,
});

const 상점표: readonly (readonly [string, string, string])[] = [
  ['녹슨 단검', '공격력 +5%', '80 G'],
  ['강철 롱소드', '공격력 +12%', '350 G'],
  ['룬 새김 도끼', '공격력 +20%', '900 G'],
  ['가죽 갑옷', '받는 피해 -8%', '100 G'],
  ['사슬 갑옷', '받는 피해 -15%', '400 G'],
  ['행운의 반지', '골드 획득 +20%', '300 G'],
  ['현자의 목걸이', '경험치 획득 +20%', '300 G'],
  ['체력 물약', '체력 50% 회복 · 던전에서 사용', '30 G'],
  ['조약돌', '값싼 기념품', '3 G'],
];

export const procedure = defineProcedure({
  procId: 'BRMO-TP-067',
  name: '상점 — 로비에서 차례로 해 본다 (2)',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [부족알림, 상점제목, 끝줄끌기, 구매알림, 단검줄, 아홉줄글, 거절골드, 딱맞게알림],
});

test(procedure, async ({ game, admin, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 바 = new HUD상단바(game);
  const 알림 = new HUD알림(game);

  const 골드맞추기 = async (골드: number): Promise<string> => {
    await GM골드(game, 골드);
    return (await GM상태(game))['골드'] ?? '';
  };

  const 새로연상점 = async (): Promise<상점창> => {
    await 열린창모두닫기(game);
    return 상점창.열기(game);
  };

  const 사고알림 = async (이름: string, 조각: string): Promise<string | null> => {
    const 상점 = await 새로연상점();
    const 앞알림 = await 알림.알림글들();
    await 상점.구매(이름);
    return 새알림기다리기(game, 앞알림, 조각);
  };

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원을 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [회원]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 회원.아이디, 회원.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(부족알림, async () => {
    await test.step('골드 100 에서 "룬 새김 도끼" 줄 [구매] 버튼 선택', async () => {
      await verify('골드 100 상태', await 골드맞추기(100), '100', { blocker: true });
      await verify('"골드가 부족합니다" 오류 알림이 노출된다', await 사고알림('룬 새김 도끼', '골드'), '골드가 부족합니다');
    });
  });

  await test.case(상점제목, async () => {
    await test.step('[상점] 메뉴 선택', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 상점 = await 새로연상점();
      const 배치 = await game.layout('/Showcase HUD/Window 상점');
      await verify('[상점] 창의 선택 가능한 요소가 화면 안에 노출되고 서로 겹치지 않는다', 배치.problems, []);
      await verify('상점 창 제목이 "상점" 으로 표시된다', await 상점.제목(), '상점');
    });
  });

  await test.case(끝줄끌기, async () => {
    await test.step('상점 목록을 위로 끌기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 상점 = await 새로연상점();
      await 상점.끝줄까지끌기();
      await verify('상점 목록 마지막 줄이 보이게 표시된다', await 상점.줄이보이나('조약돌'), true);
    });
  });

  await test.case(구매알림, async () => {
    await test.step('"녹슨 단검" 구매 후 알림 읽기', async () => {
      await verify('골드 600 상태', await 골드맞추기(600), '600', { blocker: true });
      await verify('"녹슨 단검 1개 구매" 알림이 노출된다', await 사고알림('녹슨 단검', '1개 구매'), '녹슨 단검 1개 구매');
    });
  });

  await test.case(단검줄, async () => {
    await test.step('상점 "녹슨 단검" 줄 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 상점 = await 새로연상점();
      const 줄 = await 상점.줄글('녹슨 단검');
      const 이름 = await verify('"녹슨 단검" 줄 이름이 "녹슨 단검" 으로 표시된다', 줄.이름, '녹슨 단검');
      const 설명 = await verify('"녹슨 단검" 줄 설명이 "공격력 +5%" 로 표시된다', 줄.설명, '공격력 +5%');
      const 가격 = await verify('"녹슨 단검" 줄 가격이 "80 G" 로 표시된다', 줄.가격, '80 G');
      const 구매 = await verify('"녹슨 단검" 줄에 [구매] 버튼이 활성화된다', await 상점.구매단추가켜졌나('녹슨 단검'), true);
      await verify('"녹슨 단검" 줄에 이름 · 설명 · "80 G" · [구매] 가 표시된다', 이름 && 설명 && 가격 && 구매, true);
    });
  });

  await test.case(아홉줄글, async () => {
    await test.step('상점 9종 설명 · 가격 글 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 상점 = await 새로연상점();
      const 읽은줄: string[] = [];
      for (const [이름] of 상점표) {
        const 줄 = await 상점.줄글(이름);
        읽은줄.push(`${줄.이름} | ${줄.설명} | ${줄.가격}`);
      }
      await verify('상점 9종 줄이 설명 · 가격 글과 함께 표시된다', 읽은줄, 상점표.map(([이름, 설명, 가격]) => `${이름} | ${설명} | ${가격}`));
    });
  });

  await test.case(거절골드, async () => {
    await test.step('골드 100 에서 "룬 새김 도끼" [구매] 후 골드 읽기', async () => {
      await verify('골드 100 상태', await 골드맞추기(100), '100', { blocker: true });
      await 사고알림('룬 새김 도끼', '골드');
      await verify('골드가 100 G 그대로 표시된다', await 바.골드글(), '100 G');
    });
  });

  await test.case(딱맞게알림, async () => {
    await test.step('골드 80 에서 "녹슨 단검" [구매] 버튼 한 번 선택', async () => {
      await verify('골드 80 상태', await 골드맞추기(80), '80', { blocker: true });
      await verify('"녹슨 단검 1개 구매" 알림이 노출된다', await 사고알림('녹슨 단검', '1개 구매'), '녹슨 단검 1개 구매');
    });
  });
});
