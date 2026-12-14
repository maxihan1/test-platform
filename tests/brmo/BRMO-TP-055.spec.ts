import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD상단바 } from './components/hud-window.component.js';
import { 가방개수맞추기, 가방속개수, 아이템줄글, 장착칸비우기, 장착해두기 } from './helpers/items.helper.js';
import { 바뀔때까지 } from './helpers/wait.helper.js';
import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { GM골드, GM상태, GM표 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 가방창, type 장착칸이름 } from './pages/bag.page.js';

const 용비늘표 = defineCase({
  tcId: 'BRMO-FN-ITEM-016',
  name: '로비 "/gm data item" 의 "용비늘 갑옷" 줄 읽기 시 "용비늘 갑옷" 줄이 갑옷 · 전설 · 상점가 없음 · 판매가 500 · 받는 피해 −25% · "받는 피해 -25% · 보스 처치 보상" 으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['item:용비늘 갑옷'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 반지표 = defineCase({
  tcId: 'BRMO-FN-ITEM-017',
  name: '로비 "/gm data item" 의 "행운의 반지" 줄 읽기 시 "행운의 반지" 줄이 장신구 · 희귀 · 상점가 300 · 판매가 75 · 골드 획득 +20% · "골드 획득 +20%" 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['item:행운의 반지'],
  params: null,
  expected: null,
});

const 목걸이표 = defineCase({
  tcId: 'BRMO-FN-ITEM-018',
  name: '로비 "/gm data item" 의 "현자의 목걸이" 줄 읽기 시 "현자의 목걸이" 줄이 장신구 · 희귀 · 상점가 300 · 판매가 75 · 경험치 획득 +20% · "경험치 획득 +20%" 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['item:현자의 목걸이'],
  params: null,
  expected: null,
});

const 물약표 = defineCase({
  tcId: 'BRMO-FN-ITEM-019',
  name: '로비 "/gm data item" 의 "체력 물약" 줄 읽기 시 "체력 물약" 줄이 물약 · 일반 · 상점가 30 · 판매가 7 · "체력 50% 회복 · 던전에서 사용" 으로 표시된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(GM /gm data item 결과 줄이 20초 안에 안 떴다)',
  precondition: ['로비 화면'],
  elements: ['item:체력 물약'],
  params: null,
  expected: null,
});

const 조약돌표 = defineCase({
  tcId: 'BRMO-FN-ITEM-020',
  name: '로비 "/gm data item" 의 "조약돌" 줄 읽기 시 "조약돌" 줄이 전리품 · 일반 · 상점가 3 · 판매가 1 · "값싼 기념품" 으로 표시된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(BLOCKED: 앞 케이스 BRMO-FN-ITEM-019 가 통과하지 못해 실행되지 않음)',
  precondition: ['로비 화면'],
  elements: ['item:조약돌'],
  params: null,
  expected: null,
});

const 단검장착 = defineCase({
  tcId: 'BRMO-FN-ITEM-001',
  name: '가방 "녹슨 단검" 줄 [장착] 버튼 선택 시 무기 칸에 "녹슨 단검"이 표시된다',
  platforms: ['android'],
  precondition: ['가방에 "녹슨 단검" 보유 상태'],
  elements: ['item:녹슨 단검'],
  params: null,
  expected: null,
});

const 가죽장착 = defineCase({
  tcId: 'BRMO-FN-ITEM-002',
  name: '가방 "가죽 갑옷" 줄 [장착] 버튼 선택 시 갑옷 칸에 "가죽 갑옷"이 표시된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(검증 실패: 갑옷 칸에 "가죽 갑옷"이 표시된다 · 화면 "비어 있음")',
  precondition: ['가방에 "가죽 갑옷" 보유 상태'],
  elements: ['item:가죽 갑옷'],
  params: null,
  expected: null,
});

const 반지장착 = defineCase({
  tcId: 'BRMO-FN-ITEM-003',
  name: '가방 "행운의 반지" 줄 [장착] 버튼 선택 시 장신구 칸에 "행운의 반지"가 표시된다',
  platforms: ['android'],
  precondition: ['가방에 "행운의 반지" 보유 상태'],
  elements: ['item:행운의 반지'],
  params: null,
  expected: null,
});

const 반지판매 = defineCase({
  tcId: 'BRMO-FN-ITEM-023',
  name: '반지를 낀 채 "체력 물약" 1개 판매 시 골드가 골드 획득 효과 없이 판매가만큼 늘어 표시된다',
  platforms: ['android'],
  precondition: ['"행운의 반지" 장착 · 가방에 "체력 물약" 보유 · 골드 200 상태'],
  elements: ['item:행운의 반지', 'item:체력 물약'],
  params: null,
  expected: null,
});

const 뿔표 = defineCase({
  tcId: 'BRMO-FN-ITEM-021',
  name: '로비 "/gm data item" 의 "임프의 뿔" 줄 읽기 시 "임프의 뿔" 줄이 전리품 · 일반 · 상점가 없음 · 판매가 10 · "상점에 팔 수 있는 전리품" 으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['item:임프의 뿔'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-055',
  name: '아이템 — 로비에서 차례로 해 본다 (2)',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [용비늘표, 반지표, 목걸이표, 단검장착, 반지장착, 반지판매, 뿔표, 조약돌표, 물약표, 가죽장착],
});

test(procedure, async ({ game, admin, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 바 = new HUD상단바(game);

  const 장비준비 = async (이름: string, 칸: 장착칸이름): Promise<number> => {
    await GM골드(game, 1000);
    await 장착칸비우기(game, [칸]);
    await 가방개수맞추기(game, 이름, 1);
    return 가방속개수(await GM표(game, 'bag'), 이름);
  };

  const 끼고칸읽기 = async (이름: string, 칸: 장착칸이름): Promise<string> => {
    const 가방 = await 가방창.열기(game);
    const 앞 = (await 가방.장착칸(칸)).이름;
    await 가방.장착(이름);
    return 바뀔때까지(async () => (await 가방.장착칸(칸)).이름, 앞);
  };

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원을 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [회원]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 회원.아이디, 회원.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(용비늘표, async () => {
    await test.step('"/gm data item" 의 "용비늘 갑옷" 줄 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 표 = await GM표(game, 'item');
      await verify('"용비늘 갑옷" 줄이 갑옷 · 전설 · 상점가 없음 · 판매가 500 · 받는 피해 −25% · "받는 피해 -25% · 보스 처치 보상" 으로 표시된다', 아이템줄글(표['용비늘 갑옷']), '갑옷 · 전설 · 상점가 없음 · 판매가 500 · 받는 피해 −25% · "받는 피해 -25% · 보스 처치 보상"');
    });
  });

  await test.case(반지표, async () => {
    await test.step('"/gm data item" 의 "행운의 반지" 줄 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 표 = await GM표(game, 'item');
      await verify('"행운의 반지" 줄이 장신구 · 희귀 · 상점가 300 · 판매가 75 · 골드 획득 +20% · "골드 획득 +20%" 로 표시된다', 아이템줄글(표['행운의 반지']), '장신구 · 희귀 · 상점가 300 · 판매가 75 · 골드 획득 +20% · "골드 획득 +20%"');
    });
  });

  await test.case(목걸이표, async () => {
    await test.step('"/gm data item" 의 "현자의 목걸이" 줄 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 표 = await GM표(game, 'item');
      await verify('"현자의 목걸이" 줄이 장신구 · 희귀 · 상점가 300 · 판매가 75 · 경험치 획득 +20% · "경험치 획득 +20%" 로 표시된다', 아이템줄글(표['현자의 목걸이']), '장신구 · 희귀 · 상점가 300 · 판매가 75 · 경험치 획득 +20% · "경험치 획득 +20%"');
    });
  });

  await test.case(단검장착, async () => {
    await test.step('"녹슨 단검" 줄 [장착] 버튼 선택', async () => {
      await verify('가방에 "녹슨 단검" 보유 상태', await 장비준비('녹슨 단검', '무기'), 1, { blocker: true });
      await verify('무기 칸에 "녹슨 단검"이 표시된다', await 끼고칸읽기('녹슨 단검', '무기'), '녹슨 단검');
    });
  });

  await test.case(반지장착, async () => {
    await test.step('"행운의 반지" 줄 [장착] 버튼 선택', async () => {
      await verify('가방에 "행운의 반지" 보유 상태', await 장비준비('행운의 반지', '장신구'), 1, { blocker: true });
      await verify('장신구 칸에 "행운의 반지"가 표시된다', await 끼고칸읽기('행운의 반지', '장신구'), '행운의 반지');
    });
  });

  await test.case(반지판매, async () => {
    await test.step('반지를 낀 채 "체력 물약" 1개 판매', async () => {
      await GM골드(game, 1000);
      await 장착해두기(game, '행운의 반지', '장신구');
      await 가방개수맞추기(game, '체력 물약', 3);
      await GM골드(game, 200);
      const 상태 = await GM상태(game);
      const 반지 = await verify('장신구 칸에 "행운의 반지"가 표시된다', (await (await 가방창.열기(game)).장착칸('장신구')).이름, '행운의 반지', { blocker: true });
      const 물약 = await verify('서버 가방에 "체력 물약"이 3개 표시된다', 가방속개수(await GM표(game, 'bag'), '체력 물약'), 3, { blocker: true });
      const 골드 = await verify('서버 골드가 200 으로 표시된다', 상태['골드'], '200', { blocker: true });
      await verify('"행운의 반지" 장착 · 가방에 "체력 물약" 보유 · 골드 200 상태', 반지 && 물약 && 골드, true, { blocker: true });
      const 가방 = await 가방창.열기(game);
      const 앞 = await 바.골드글();
      await 가방.판매('체력 물약');
      await verify('골드가 골드 획득 효과 없이 판매가만큼 늘어 표시된다', await 바뀔때까지(() => 바.골드글(), 앞), '207 G');
    });
  });

  await test.case(뿔표, async () => {
    await test.step('"/gm data item" 의 "임프의 뿔" 줄 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 표 = await GM표(game, 'item');
      await verify('"임프의 뿔" 줄이 전리품 · 일반 · 상점가 없음 · 판매가 10 · "상점에 팔 수 있는 전리품" 으로 표시된다', 아이템줄글(표['임프의 뿔']), '전리품 · 일반 · 상점가 없음 · 판매가 10 · "상점에 팔 수 있는 전리품"');
    });
  });

  await test.case(조약돌표, async () => {
    await test.step('"/gm data item" 의 "조약돌" 줄 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 표 = await GM표(game, 'item');
      await verify('"조약돌" 줄이 전리품 · 일반 · 상점가 3 · 판매가 1 · "값싼 기념품" 으로 표시된다', 아이템줄글(표['조약돌']), '전리품 · 일반 · 상점가 3 · 판매가 1 · "값싼 기념품"');
    });
  });

  await test.case(물약표, async () => {
    await test.step('"/gm data item" 의 "체력 물약" 줄 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 표 = await GM표(game, 'item');
      await verify('"체력 물약" 줄이 물약 · 일반 · 상점가 30 · 판매가 7 · "체력 50% 회복 · 던전에서 사용" 으로 표시된다', 아이템줄글(표['체력 물약']), '물약 · 일반 · 상점가 30 · 판매가 7 · "체력 50% 회복 · 던전에서 사용"');
    });
  });

  await test.case(가죽장착, async () => {
    await test.step('"가죽 갑옷" 줄 [장착] 버튼 선택', async () => {
      await verify('가방에 "가죽 갑옷" 보유 상태', await 장비준비('가죽 갑옷', '갑옷'), 1, { blocker: true });
      await verify('갑옷 칸에 "가죽 갑옷"이 표시된다', await 끼고칸읽기('가죽 갑옷', '갑옷'), '가죽 갑옷');
    });
  });
});
