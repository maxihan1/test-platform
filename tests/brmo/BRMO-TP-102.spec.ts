import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { GM읽기, 값꺼내기 } from './helpers/game-state.helper.js';
import { 로그인하기, 로비로, 장면 } from './helpers/scene.helper.js';

const 행운의반지줄 = defineCase({
  tcId: 'BRMO-FN-ITEM-025',
  name: '로비 화면 GM data item 명령 입력 후 [행운의 반지] 줄 읽기 시 [행운의 반지] 줄의 분류 · 등급 · 상점가 · 판매가 · 효과 · 설명이 아이템 표 값과 같게 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['item:행운의 반지'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 현자의목걸이줄 = defineCase({
  tcId: 'BRMO-FN-ITEM-026',
  name: '로비 화면 GM data item 명령 입력 후 [현자의 목걸이] 줄 읽기 시 [현자의 목걸이] 줄의 분류 · 등급 · 상점가 · 판매가 · 효과 · 설명이 아이템 표 값과 같게 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['item:현자의 목걸이'],
  params: null,
  expected: null,
});

const 체력물약줄 = defineCase({
  tcId: 'BRMO-FN-ITEM-027',
  name: '로비 화면 GM data item 명령 입력 후 [체력 물약] 줄 읽기 시 [체력 물약] 줄의 분류 · 등급 · 상점가 · 판매가 · 효과 · 설명이 아이템 표 값과 같게 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['item:체력 물약'],
  params: null,
  expected: null,
});

const 조약돌줄 = defineCase({
  tcId: 'BRMO-FN-ITEM-028',
  name: '로비 화면 GM data item 명령 입력 후 [조약돌] 줄 읽기 시 [조약돌] 줄의 분류 · 등급 · 상점가 · 판매가 · 효과 · 설명이 아이템 표 값과 같게 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['item:조약돌'],
  params: null,
  expected: null,
});

const 임프의뿔줄 = defineCase({
  tcId: 'BRMO-FN-ITEM-029',
  name: '로비 화면 GM data item 명령 입력 후 [임프의 뿔] 줄 읽기 시 [임프의 뿔] 줄의 분류 · 등급 · 상점가 · 판매가 · 효과 · 설명이 아이템 표 값과 같게 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['item:임프의 뿔'],
  params: null,
  expected: null,
});

const 보스의왕관조각줄 = defineCase({
  tcId: 'BRMO-FN-ITEM-030',
  name: '로비 화면 GM data item 명령 입력 후 [보스의 왕관 조각] 줄 읽기 시 [보스의 왕관 조각] 줄의 분류 · 등급 · 상점가 · 판매가 · 효과 · 설명이 아이템 표 값과 같게 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['item:보스의 왕관 조각'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-102',
  name: '로비에서 GM data item 으로 아이템 표를 읽어 장신구 · 물약 · 전리품 6종의 분류 · 등급 · 가격 · 효과 · 설명을 기획서 표와 비교한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [행운의반지줄, 현자의목걸이줄, 체력물약줄, 조약돌줄, 임프의뿔줄, 보스의왕관조각줄],
});

test(procedure, async ({ game, admin, params }) => {
  const 아이디 = params.loginId ?? '';
  const 비밀번호 = params.loginPassword ?? '';
  const 로비에서기 = async (): Promise<void> => {
    await 로그인하기(game, 아이디, 비밀번호);
    await 로비로(game, admin);
  };
  const 아이템줄 = async (이름: string): Promise<string> => (await GM읽기(game, 'data item')).find((줄) => 줄.includes(`data item ${이름} 분류=`)) ?? '';

  await test.cleanup('바꾼 서버 상태 없음 — 치울 것 없음', async () => {});

  await test.step('일반 회원 로그인 후 로비 진입', async () => {
    await 로비에서기();
  });

  await test.case(행운의반지줄, async () => {
    await test.step('GM data item 명령 입력 후 [행운의 반지] 줄 읽기', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', { blocker: true });
      const 줄 = await 아이템줄('행운의 반지');
      const 분류 = await verify.element('[행운의 반지] 분류가 "장신구" 로 표시된다', 'item:행운의 반지', 값꺼내기([줄], '분류'), '장신구');
      const 등급 = await verify.element('[행운의 반지] 등급이 "희귀" 로 표시된다', 'item:행운의 반지', 값꺼내기([줄], '등급'), '희귀');
      const 상점가 = await verify.element('[행운의 반지] 상점가가 300 으로 표시된다', 'item:행운의 반지', 값꺼내기([줄], '상점가'), '300');
      const 판매가 = await verify.element('[행운의 반지] 판매가가 75 로 표시된다', 'item:행운의 반지', 값꺼내기([줄], '판매가'), '75');
      const 공격값 = await verify.element('[행운의 반지] 공격이 0 으로 표시된다', 'item:행운의 반지', Number(값꺼내기([줄], '공격') ?? Number.NaN), 0);
      const 방어값 = await verify.element('[행운의 반지] 방어가 0 으로 표시된다', 'item:행운의 반지', Number(값꺼내기([줄], '방어') ?? Number.NaN), 0);
      const 골드값 = await verify.element('[행운의 반지] 골드획득이 0.2 로 표시된다', 'item:행운의 반지', Number(값꺼내기([줄], '골드획득') ?? Number.NaN), 0.2);
      const 경험치값 = await verify.element('[행운의 반지] 경험치획득이 0 으로 표시된다', 'item:행운의 반지', Number(값꺼내기([줄], '경험치획득') ?? Number.NaN), 0);
      const 설명 = await verify.element('[행운의 반지] 설명이 "골드 획득 +20%" 로 표시된다', 'item:행운의 반지', 줄.split(' 설명=')[1] ?? '', '골드 획득 +20%');
      await verify('[행운의 반지] 줄의 분류 · 등급 · 상점가 · 판매가 · 효과 · 설명이 아이템 표 값과 같게 표시된다', 분류 && 등급 && 상점가 && 판매가 && 공격값 && 방어값 && 골드값 && 경험치값 && 설명, true);
    });
  });

  await test.case(현자의목걸이줄, async () => {
    await test.step('GM data item 명령 입력 후 [현자의 목걸이] 줄 읽기', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', { blocker: true });
      const 줄 = await 아이템줄('현자의 목걸이');
      const 분류 = await verify.element('[현자의 목걸이] 분류가 "장신구" 로 표시된다', 'item:현자의 목걸이', 값꺼내기([줄], '분류'), '장신구');
      const 등급 = await verify.element('[현자의 목걸이] 등급이 "희귀" 로 표시된다', 'item:현자의 목걸이', 값꺼내기([줄], '등급'), '희귀');
      const 상점가 = await verify.element('[현자의 목걸이] 상점가가 300 으로 표시된다', 'item:현자의 목걸이', 값꺼내기([줄], '상점가'), '300');
      const 판매가 = await verify.element('[현자의 목걸이] 판매가가 75 로 표시된다', 'item:현자의 목걸이', 값꺼내기([줄], '판매가'), '75');
      const 공격값 = await verify.element('[현자의 목걸이] 공격이 0 으로 표시된다', 'item:현자의 목걸이', Number(값꺼내기([줄], '공격') ?? Number.NaN), 0);
      const 방어값 = await verify.element('[현자의 목걸이] 방어가 0 으로 표시된다', 'item:현자의 목걸이', Number(값꺼내기([줄], '방어') ?? Number.NaN), 0);
      const 골드값 = await verify.element('[현자의 목걸이] 골드획득이 0 으로 표시된다', 'item:현자의 목걸이', Number(값꺼내기([줄], '골드획득') ?? Number.NaN), 0);
      const 경험치값 = await verify.element('[현자의 목걸이] 경험치획득이 0.2 로 표시된다', 'item:현자의 목걸이', Number(값꺼내기([줄], '경험치획득') ?? Number.NaN), 0.2);
      const 설명 = await verify.element('[현자의 목걸이] 설명이 "경험치 획득 +20%" 로 표시된다', 'item:현자의 목걸이', 줄.split(' 설명=')[1] ?? '', '경험치 획득 +20%');
      await verify('[현자의 목걸이] 줄의 분류 · 등급 · 상점가 · 판매가 · 효과 · 설명이 아이템 표 값과 같게 표시된다', 분류 && 등급 && 상점가 && 판매가 && 공격값 && 방어값 && 골드값 && 경험치값 && 설명, true);
    });
  });

  await test.case(체력물약줄, async () => {
    await test.step('GM data item 명령 입력 후 [체력 물약] 줄 읽기', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', { blocker: true });
      const 줄 = await 아이템줄('체력 물약');
      const 분류 = await verify.element('[체력 물약] 분류가 "물약" 으로 표시된다', 'item:체력 물약', 값꺼내기([줄], '분류'), '물약');
      const 등급 = await verify.element('[체력 물약] 등급이 "일반" 으로 표시된다', 'item:체력 물약', 값꺼내기([줄], '등급'), '일반');
      const 상점가 = await verify.element('[체력 물약] 상점가가 30 으로 표시된다', 'item:체력 물약', 값꺼내기([줄], '상점가'), '30');
      const 판매가 = await verify.element('[체력 물약] 판매가가 7 로 표시된다', 'item:체력 물약', 값꺼내기([줄], '판매가'), '7');
      const 공격값 = await verify.element('[체력 물약] 공격이 0 으로 표시된다', 'item:체력 물약', Number(값꺼내기([줄], '공격') ?? Number.NaN), 0);
      const 방어값 = await verify.element('[체력 물약] 방어가 0 으로 표시된다', 'item:체력 물약', Number(값꺼내기([줄], '방어') ?? Number.NaN), 0);
      const 골드값 = await verify.element('[체력 물약] 골드획득이 0 으로 표시된다', 'item:체력 물약', Number(값꺼내기([줄], '골드획득') ?? Number.NaN), 0);
      const 경험치값 = await verify.element('[체력 물약] 경험치획득이 0 으로 표시된다', 'item:체력 물약', Number(값꺼내기([줄], '경험치획득') ?? Number.NaN), 0);
      const 설명 = await verify.element('[체력 물약] 설명이 "체력 50% 회복 · 던전에서 사용" 으로 표시된다', 'item:체력 물약', 줄.split(' 설명=')[1] ?? '', '체력 50% 회복 · 던전에서 사용');
      await verify('[체력 물약] 줄의 분류 · 등급 · 상점가 · 판매가 · 효과 · 설명이 아이템 표 값과 같게 표시된다', 분류 && 등급 && 상점가 && 판매가 && 공격값 && 방어값 && 골드값 && 경험치값 && 설명, true);
    });
  });

  await test.case(조약돌줄, async () => {
    await test.step('GM data item 명령 입력 후 [조약돌] 줄 읽기', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', { blocker: true });
      const 줄 = await 아이템줄('조약돌');
      const 분류 = await verify.element('[조약돌] 분류가 "전리품" 으로 표시된다', 'item:조약돌', 값꺼내기([줄], '분류'), '전리품');
      const 등급 = await verify.element('[조약돌] 등급이 "일반" 으로 표시된다', 'item:조약돌', 값꺼내기([줄], '등급'), '일반');
      const 상점가 = await verify.element('[조약돌] 상점가가 3 으로 표시된다', 'item:조약돌', 값꺼내기([줄], '상점가'), '3');
      const 판매가 = await verify.element('[조약돌] 판매가가 1 로 표시된다', 'item:조약돌', 값꺼내기([줄], '판매가'), '1');
      const 공격값 = await verify.element('[조약돌] 공격이 0 으로 표시된다', 'item:조약돌', Number(값꺼내기([줄], '공격') ?? Number.NaN), 0);
      const 방어값 = await verify.element('[조약돌] 방어가 0 으로 표시된다', 'item:조약돌', Number(값꺼내기([줄], '방어') ?? Number.NaN), 0);
      const 골드값 = await verify.element('[조약돌] 골드획득이 0 으로 표시된다', 'item:조약돌', Number(값꺼내기([줄], '골드획득') ?? Number.NaN), 0);
      const 경험치값 = await verify.element('[조약돌] 경험치획득이 0 으로 표시된다', 'item:조약돌', Number(값꺼내기([줄], '경험치획득') ?? Number.NaN), 0);
      const 설명 = await verify.element('[조약돌] 설명이 "값싼 기념품" 으로 표시된다', 'item:조약돌', 줄.split(' 설명=')[1] ?? '', '값싼 기념품');
      await verify('[조약돌] 줄의 분류 · 등급 · 상점가 · 판매가 · 효과 · 설명이 아이템 표 값과 같게 표시된다', 분류 && 등급 && 상점가 && 판매가 && 공격값 && 방어값 && 골드값 && 경험치값 && 설명, true);
    });
  });

  await test.case(임프의뿔줄, async () => {
    await test.step('GM data item 명령 입력 후 [임프의 뿔] 줄 읽기', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', { blocker: true });
      const 줄 = await 아이템줄('임프의 뿔');
      const 분류 = await verify.element('[임프의 뿔] 분류가 "전리품" 으로 표시된다', 'item:임프의 뿔', 값꺼내기([줄], '분류'), '전리품');
      const 등급 = await verify.element('[임프의 뿔] 등급이 "일반" 으로 표시된다', 'item:임프의 뿔', 값꺼내기([줄], '등급'), '일반');
      const 상점가 = await verify.element('[임프의 뿔] 상점가가 "없음" 으로 표시된다', 'item:임프의 뿔', 값꺼내기([줄], '상점가'), '없음');
      const 판매가 = await verify.element('[임프의 뿔] 판매가가 10 으로 표시된다', 'item:임프의 뿔', 값꺼내기([줄], '판매가'), '10');
      const 공격값 = await verify.element('[임프의 뿔] 공격이 0 으로 표시된다', 'item:임프의 뿔', Number(값꺼내기([줄], '공격') ?? Number.NaN), 0);
      const 방어값 = await verify.element('[임프의 뿔] 방어가 0 으로 표시된다', 'item:임프의 뿔', Number(값꺼내기([줄], '방어') ?? Number.NaN), 0);
      const 골드값 = await verify.element('[임프의 뿔] 골드획득이 0 으로 표시된다', 'item:임프의 뿔', Number(값꺼내기([줄], '골드획득') ?? Number.NaN), 0);
      const 경험치값 = await verify.element('[임프의 뿔] 경험치획득이 0 으로 표시된다', 'item:임프의 뿔', Number(값꺼내기([줄], '경험치획득') ?? Number.NaN), 0);
      const 설명 = await verify.element('[임프의 뿔] 설명이 "상점에 팔 수 있는 전리품" 으로 표시된다', 'item:임프의 뿔', 줄.split(' 설명=')[1] ?? '', '상점에 팔 수 있는 전리품');
      await verify('[임프의 뿔] 줄의 분류 · 등급 · 상점가 · 판매가 · 효과 · 설명이 아이템 표 값과 같게 표시된다', 분류 && 등급 && 상점가 && 판매가 && 공격값 && 방어값 && 골드값 && 경험치값 && 설명, true);
    });
  });

  await test.case(보스의왕관조각줄, async () => {
    await test.step('GM data item 명령 입력 후 [보스의 왕관 조각] 줄 읽기', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', { blocker: true });
      const 줄 = await 아이템줄('보스의 왕관 조각');
      const 분류 = await verify.element('[보스의 왕관 조각] 분류가 "전리품" 으로 표시된다', 'item:보스의 왕관 조각', 값꺼내기([줄], '분류'), '전리품');
      const 등급 = await verify.element('[보스의 왕관 조각] 등급이 "영웅" 으로 표시된다', 'item:보스의 왕관 조각', 값꺼내기([줄], '등급'), '영웅');
      const 상점가 = await verify.element('[보스의 왕관 조각] 상점가가 "없음" 으로 표시된다', 'item:보스의 왕관 조각', 값꺼내기([줄], '상점가'), '없음');
      const 판매가 = await verify.element('[보스의 왕관 조각] 판매가가 200 으로 표시된다', 'item:보스의 왕관 조각', 값꺼내기([줄], '판매가'), '200');
      const 공격값 = await verify.element('[보스의 왕관 조각] 공격이 0 으로 표시된다', 'item:보스의 왕관 조각', Number(값꺼내기([줄], '공격') ?? Number.NaN), 0);
      const 방어값 = await verify.element('[보스의 왕관 조각] 방어가 0 으로 표시된다', 'item:보스의 왕관 조각', Number(값꺼내기([줄], '방어') ?? Number.NaN), 0);
      const 골드값 = await verify.element('[보스의 왕관 조각] 골드획득이 0 으로 표시된다', 'item:보스의 왕관 조각', Number(값꺼내기([줄], '골드획득') ?? Number.NaN), 0);
      const 경험치값 = await verify.element('[보스의 왕관 조각] 경험치획득이 0 으로 표시된다', 'item:보스의 왕관 조각', Number(값꺼내기([줄], '경험치획득') ?? Number.NaN), 0);
      const 설명 = await verify.element('[보스의 왕관 조각] 설명이 "상점에 비싸게 팔 수 있는 전리품" 으로 표시된다', 'item:보스의 왕관 조각', 줄.split(' 설명=')[1] ?? '', '상점에 비싸게 팔 수 있는 전리품');
      await verify('[보스의 왕관 조각] 줄의 분류 · 등급 · 상점가 · 판매가 · 효과 · 설명이 아이템 표 값과 같게 표시된다', 분류 && 등급 && 상점가 && 판매가 && 공격값 && 방어값 && 골드값 && 경험치값 && 설명, true);
    });
  });
});
