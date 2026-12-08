import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { GM읽기, 값꺼내기 } from './helpers/game-state.helper.js';
import { 로그인하기, 로비로, 장면 } from './helpers/scene.helper.js';

const 녹슨단검줄 = defineCase({
  tcId: 'BRMO-FN-ITEM-018',
  name: '로비 화면 GM data item 명령 입력 후 [녹슨 단검] 줄 읽기 시 [녹슨 단검] 줄의 분류 · 등급 · 상점가 · 판매가 · 효과 · 설명이 아이템 표 값과 같게 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['item:녹슨 단검'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 강철롱소드줄 = defineCase({
  tcId: 'BRMO-FN-ITEM-019',
  name: '로비 화면 GM data item 명령 입력 후 [강철 롱소드] 줄 읽기 시 [강철 롱소드] 줄의 분류 · 등급 · 상점가 · 판매가 · 효과 · 설명이 아이템 표 값과 같게 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['item:강철 롱소드'],
  params: null,
  expected: null,
});

const 룬새김도끼줄 = defineCase({
  tcId: 'BRMO-FN-ITEM-020',
  name: '로비 화면 GM data item 명령 입력 후 [룬 새김 도끼] 줄 읽기 시 [룬 새김 도끼] 줄의 분류 · 등급 · 상점가 · 판매가 · 효과 · 설명이 아이템 표 값과 같게 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['item:룬 새김 도끼'],
  params: null,
  expected: null,
});

const 불꽃의검줄 = defineCase({
  tcId: 'BRMO-FN-ITEM-021',
  name: '로비 화면 GM data item 명령 입력 후 [불꽃의 검] 줄 읽기 시 [불꽃의 검] 줄의 분류 · 등급 · 상점가 · 판매가 · 효과 · 설명이 아이템 표 값과 같게 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['item:불꽃의 검'],
  params: null,
  expected: null,
});

const 가죽갑옷줄 = defineCase({
  tcId: 'BRMO-FN-ITEM-022',
  name: '로비 화면 GM data item 명령 입력 후 [가죽 갑옷] 줄 읽기 시 [가죽 갑옷] 줄의 분류 · 등급 · 상점가 · 판매가 · 효과 · 설명이 아이템 표 값과 같게 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['item:가죽 갑옷'],
  params: null,
  expected: null,
});

const 사슬갑옷줄 = defineCase({
  tcId: 'BRMO-FN-ITEM-023',
  name: '로비 화면 GM data item 명령 입력 후 [사슬 갑옷] 줄 읽기 시 [사슬 갑옷] 줄의 분류 · 등급 · 상점가 · 판매가 · 효과 · 설명이 아이템 표 값과 같게 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['item:사슬 갑옷'],
  params: null,
  expected: null,
});

const 용비늘갑옷줄 = defineCase({
  tcId: 'BRMO-FN-ITEM-024',
  name: '로비 화면 GM data item 명령 입력 후 [용비늘 갑옷] 줄 읽기 시 [용비늘 갑옷] 줄의 분류 · 등급 · 상점가 · 판매가 · 효과 · 설명이 아이템 표 값과 같게 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['item:용비늘 갑옷'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-101',
  name: '로비에서 GM data item 으로 아이템 표를 읽어 무기 · 갑옷 7종의 분류 · 등급 · 가격 · 효과 · 설명을 기획서 표와 비교한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [녹슨단검줄, 강철롱소드줄, 룬새김도끼줄, 불꽃의검줄, 가죽갑옷줄, 사슬갑옷줄, 용비늘갑옷줄],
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

  await test.case(녹슨단검줄, async () => {
    await test.step('GM data item 명령 입력 후 [녹슨 단검] 줄 읽기', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', { blocker: true });
      const 줄 = await 아이템줄('녹슨 단검');
      const 분류 = await verify.element('[녹슨 단검] 분류가 "무기" 로 표시된다', 'item:녹슨 단검', 값꺼내기([줄], '분류'), '무기');
      const 등급 = await verify.element('[녹슨 단검] 등급이 "일반" 으로 표시된다', 'item:녹슨 단검', 값꺼내기([줄], '등급'), '일반');
      const 상점가 = await verify.element('[녹슨 단검] 상점가가 80 으로 표시된다', 'item:녹슨 단검', 값꺼내기([줄], '상점가'), '80');
      const 판매가 = await verify.element('[녹슨 단검] 판매가가 20 으로 표시된다', 'item:녹슨 단검', 값꺼내기([줄], '판매가'), '20');
      const 공격값 = await verify.element('[녹슨 단검] 공격이 0.05 로 표시된다', 'item:녹슨 단검', Number(값꺼내기([줄], '공격') ?? Number.NaN), 0.05);
      const 방어값 = await verify.element('[녹슨 단검] 방어가 0 으로 표시된다', 'item:녹슨 단검', Number(값꺼내기([줄], '방어') ?? Number.NaN), 0);
      const 골드값 = await verify.element('[녹슨 단검] 골드획득이 0 으로 표시된다', 'item:녹슨 단검', Number(값꺼내기([줄], '골드획득') ?? Number.NaN), 0);
      const 경험치값 = await verify.element('[녹슨 단검] 경험치획득이 0 으로 표시된다', 'item:녹슨 단검', Number(값꺼내기([줄], '경험치획득') ?? Number.NaN), 0);
      const 설명 = await verify.element('[녹슨 단검] 설명이 "공격력 +5%" 로 표시된다', 'item:녹슨 단검', 줄.split(' 설명=')[1] ?? '', '공격력 +5%');
      await verify('[녹슨 단검] 줄의 분류 · 등급 · 상점가 · 판매가 · 효과 · 설명이 아이템 표 값과 같게 표시된다', 분류 && 등급 && 상점가 && 판매가 && 공격값 && 방어값 && 골드값 && 경험치값 && 설명, true);
    });
  });

  await test.case(강철롱소드줄, async () => {
    await test.step('GM data item 명령 입력 후 [강철 롱소드] 줄 읽기', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', { blocker: true });
      const 줄 = await 아이템줄('강철 롱소드');
      const 분류 = await verify.element('[강철 롱소드] 분류가 "무기" 로 표시된다', 'item:강철 롱소드', 값꺼내기([줄], '분류'), '무기');
      const 등급 = await verify.element('[강철 롱소드] 등급이 "희귀" 로 표시된다', 'item:강철 롱소드', 값꺼내기([줄], '등급'), '희귀');
      const 상점가 = await verify.element('[강철 롱소드] 상점가가 350 으로 표시된다', 'item:강철 롱소드', 값꺼내기([줄], '상점가'), '350');
      const 판매가 = await verify.element('[강철 롱소드] 판매가가 87 로 표시된다', 'item:강철 롱소드', 값꺼내기([줄], '판매가'), '87');
      const 공격값 = await verify.element('[강철 롱소드] 공격이 0.12 로 표시된다', 'item:강철 롱소드', Number(값꺼내기([줄], '공격') ?? Number.NaN), 0.12);
      const 방어값 = await verify.element('[강철 롱소드] 방어가 0 으로 표시된다', 'item:강철 롱소드', Number(값꺼내기([줄], '방어') ?? Number.NaN), 0);
      const 골드값 = await verify.element('[강철 롱소드] 골드획득이 0 으로 표시된다', 'item:강철 롱소드', Number(값꺼내기([줄], '골드획득') ?? Number.NaN), 0);
      const 경험치값 = await verify.element('[강철 롱소드] 경험치획득이 0 으로 표시된다', 'item:강철 롱소드', Number(값꺼내기([줄], '경험치획득') ?? Number.NaN), 0);
      const 설명 = await verify.element('[강철 롱소드] 설명이 "공격력 +12%" 로 표시된다', 'item:강철 롱소드', 줄.split(' 설명=')[1] ?? '', '공격력 +12%');
      await verify('[강철 롱소드] 줄의 분류 · 등급 · 상점가 · 판매가 · 효과 · 설명이 아이템 표 값과 같게 표시된다', 분류 && 등급 && 상점가 && 판매가 && 공격값 && 방어값 && 골드값 && 경험치값 && 설명, true);
    });
  });

  await test.case(룬새김도끼줄, async () => {
    await test.step('GM data item 명령 입력 후 [룬 새김 도끼] 줄 읽기', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', { blocker: true });
      const 줄 = await 아이템줄('룬 새김 도끼');
      const 분류 = await verify.element('[룬 새김 도끼] 분류가 "무기" 로 표시된다', 'item:룬 새김 도끼', 값꺼내기([줄], '분류'), '무기');
      const 등급 = await verify.element('[룬 새김 도끼] 등급이 "영웅" 으로 표시된다', 'item:룬 새김 도끼', 값꺼내기([줄], '등급'), '영웅');
      const 상점가 = await verify.element('[룬 새김 도끼] 상점가가 900 으로 표시된다', 'item:룬 새김 도끼', 값꺼내기([줄], '상점가'), '900');
      const 판매가 = await verify.element('[룬 새김 도끼] 판매가가 225 로 표시된다', 'item:룬 새김 도끼', 값꺼내기([줄], '판매가'), '225');
      const 공격값 = await verify.element('[룬 새김 도끼] 공격이 0.2 로 표시된다', 'item:룬 새김 도끼', Number(값꺼내기([줄], '공격') ?? Number.NaN), 0.2);
      const 방어값 = await verify.element('[룬 새김 도끼] 방어가 0 으로 표시된다', 'item:룬 새김 도끼', Number(값꺼내기([줄], '방어') ?? Number.NaN), 0);
      const 골드값 = await verify.element('[룬 새김 도끼] 골드획득이 0 으로 표시된다', 'item:룬 새김 도끼', Number(값꺼내기([줄], '골드획득') ?? Number.NaN), 0);
      const 경험치값 = await verify.element('[룬 새김 도끼] 경험치획득이 0 으로 표시된다', 'item:룬 새김 도끼', Number(값꺼내기([줄], '경험치획득') ?? Number.NaN), 0);
      const 설명 = await verify.element('[룬 새김 도끼] 설명이 "공격력 +20%" 로 표시된다', 'item:룬 새김 도끼', 줄.split(' 설명=')[1] ?? '', '공격력 +20%');
      await verify('[룬 새김 도끼] 줄의 분류 · 등급 · 상점가 · 판매가 · 효과 · 설명이 아이템 표 값과 같게 표시된다', 분류 && 등급 && 상점가 && 판매가 && 공격값 && 방어값 && 골드값 && 경험치값 && 설명, true);
    });
  });

  await test.case(불꽃의검줄, async () => {
    await test.step('GM data item 명령 입력 후 [불꽃의 검] 줄 읽기', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', { blocker: true });
      const 줄 = await 아이템줄('불꽃의 검');
      const 분류 = await verify.element('[불꽃의 검] 분류가 "무기" 로 표시된다', 'item:불꽃의 검', 값꺼내기([줄], '분류'), '무기');
      const 등급 = await verify.element('[불꽃의 검] 등급이 "전설" 로 표시된다', 'item:불꽃의 검', 값꺼내기([줄], '등급'), '전설');
      const 상점가 = await verify.element('[불꽃의 검] 상점가가 "없음" 으로 표시된다', 'item:불꽃의 검', 값꺼내기([줄], '상점가'), '없음');
      const 판매가 = await verify.element('[불꽃의 검] 판매가가 500 으로 표시된다', 'item:불꽃의 검', 값꺼내기([줄], '판매가'), '500');
      const 공격값 = await verify.element('[불꽃의 검] 공격이 0.3 으로 표시된다', 'item:불꽃의 검', Number(값꺼내기([줄], '공격') ?? Number.NaN), 0.3);
      const 방어값 = await verify.element('[불꽃의 검] 방어가 0 으로 표시된다', 'item:불꽃의 검', Number(값꺼내기([줄], '방어') ?? Number.NaN), 0);
      const 골드값 = await verify.element('[불꽃의 검] 골드획득이 0 으로 표시된다', 'item:불꽃의 검', Number(값꺼내기([줄], '골드획득') ?? Number.NaN), 0);
      const 경험치값 = await verify.element('[불꽃의 검] 경험치획득이 0 으로 표시된다', 'item:불꽃의 검', Number(값꺼내기([줄], '경험치획득') ?? Number.NaN), 0);
      const 설명 = await verify.element('[불꽃의 검] 설명이 "공격력 +30% · 보스 처치 보상" 으로 표시된다', 'item:불꽃의 검', 줄.split(' 설명=')[1] ?? '', '공격력 +30% · 보스 처치 보상');
      await verify('[불꽃의 검] 줄의 분류 · 등급 · 상점가 · 판매가 · 효과 · 설명이 아이템 표 값과 같게 표시된다', 분류 && 등급 && 상점가 && 판매가 && 공격값 && 방어값 && 골드값 && 경험치값 && 설명, true);
    });
  });

  await test.case(가죽갑옷줄, async () => {
    await test.step('GM data item 명령 입력 후 [가죽 갑옷] 줄 읽기', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', { blocker: true });
      const 줄 = await 아이템줄('가죽 갑옷');
      const 분류 = await verify.element('[가죽 갑옷] 분류가 "갑옷" 으로 표시된다', 'item:가죽 갑옷', 값꺼내기([줄], '분류'), '갑옷');
      const 등급 = await verify.element('[가죽 갑옷] 등급이 "일반" 으로 표시된다', 'item:가죽 갑옷', 값꺼내기([줄], '등급'), '일반');
      const 상점가 = await verify.element('[가죽 갑옷] 상점가가 100 으로 표시된다', 'item:가죽 갑옷', 값꺼내기([줄], '상점가'), '100');
      const 판매가 = await verify.element('[가죽 갑옷] 판매가가 25 로 표시된다', 'item:가죽 갑옷', 값꺼내기([줄], '판매가'), '25');
      const 공격값 = await verify.element('[가죽 갑옷] 공격이 0 으로 표시된다', 'item:가죽 갑옷', Number(값꺼내기([줄], '공격') ?? Number.NaN), 0);
      const 방어값 = await verify.element('[가죽 갑옷] 방어가 0.08 로 표시된다', 'item:가죽 갑옷', Number(값꺼내기([줄], '방어') ?? Number.NaN), 0.08);
      const 골드값 = await verify.element('[가죽 갑옷] 골드획득이 0 으로 표시된다', 'item:가죽 갑옷', Number(값꺼내기([줄], '골드획득') ?? Number.NaN), 0);
      const 경험치값 = await verify.element('[가죽 갑옷] 경험치획득이 0 으로 표시된다', 'item:가죽 갑옷', Number(값꺼내기([줄], '경험치획득') ?? Number.NaN), 0);
      const 설명 = await verify.element('[가죽 갑옷] 설명이 "받는 피해 -8%" 로 표시된다', 'item:가죽 갑옷', 줄.split(' 설명=')[1] ?? '', '받는 피해 -8%');
      await verify('[가죽 갑옷] 줄의 분류 · 등급 · 상점가 · 판매가 · 효과 · 설명이 아이템 표 값과 같게 표시된다', 분류 && 등급 && 상점가 && 판매가 && 공격값 && 방어값 && 골드값 && 경험치값 && 설명, true);
    });
  });

  await test.case(사슬갑옷줄, async () => {
    await test.step('GM data item 명령 입력 후 [사슬 갑옷] 줄 읽기', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', { blocker: true });
      const 줄 = await 아이템줄('사슬 갑옷');
      const 분류 = await verify.element('[사슬 갑옷] 분류가 "갑옷" 으로 표시된다', 'item:사슬 갑옷', 값꺼내기([줄], '분류'), '갑옷');
      const 등급 = await verify.element('[사슬 갑옷] 등급이 "희귀" 로 표시된다', 'item:사슬 갑옷', 값꺼내기([줄], '등급'), '희귀');
      const 상점가 = await verify.element('[사슬 갑옷] 상점가가 400 으로 표시된다', 'item:사슬 갑옷', 값꺼내기([줄], '상점가'), '400');
      const 판매가 = await verify.element('[사슬 갑옷] 판매가가 100 으로 표시된다', 'item:사슬 갑옷', 값꺼내기([줄], '판매가'), '100');
      const 공격값 = await verify.element('[사슬 갑옷] 공격이 0 으로 표시된다', 'item:사슬 갑옷', Number(값꺼내기([줄], '공격') ?? Number.NaN), 0);
      const 방어값 = await verify.element('[사슬 갑옷] 방어가 0.15 로 표시된다', 'item:사슬 갑옷', Number(값꺼내기([줄], '방어') ?? Number.NaN), 0.15);
      const 골드값 = await verify.element('[사슬 갑옷] 골드획득이 0 으로 표시된다', 'item:사슬 갑옷', Number(값꺼내기([줄], '골드획득') ?? Number.NaN), 0);
      const 경험치값 = await verify.element('[사슬 갑옷] 경험치획득이 0 으로 표시된다', 'item:사슬 갑옷', Number(값꺼내기([줄], '경험치획득') ?? Number.NaN), 0);
      const 설명 = await verify.element('[사슬 갑옷] 설명이 "받는 피해 -15%" 로 표시된다', 'item:사슬 갑옷', 줄.split(' 설명=')[1] ?? '', '받는 피해 -15%');
      await verify('[사슬 갑옷] 줄의 분류 · 등급 · 상점가 · 판매가 · 효과 · 설명이 아이템 표 값과 같게 표시된다', 분류 && 등급 && 상점가 && 판매가 && 공격값 && 방어값 && 골드값 && 경험치값 && 설명, true);
    });
  });

  await test.case(용비늘갑옷줄, async () => {
    await test.step('GM data item 명령 입력 후 [용비늘 갑옷] 줄 읽기', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', { blocker: true });
      const 줄 = await 아이템줄('용비늘 갑옷');
      const 분류 = await verify.element('[용비늘 갑옷] 분류가 "갑옷" 으로 표시된다', 'item:용비늘 갑옷', 값꺼내기([줄], '분류'), '갑옷');
      const 등급 = await verify.element('[용비늘 갑옷] 등급이 "전설" 로 표시된다', 'item:용비늘 갑옷', 값꺼내기([줄], '등급'), '전설');
      const 상점가 = await verify.element('[용비늘 갑옷] 상점가가 "없음" 으로 표시된다', 'item:용비늘 갑옷', 값꺼내기([줄], '상점가'), '없음');
      const 판매가 = await verify.element('[용비늘 갑옷] 판매가가 500 으로 표시된다', 'item:용비늘 갑옷', 값꺼내기([줄], '판매가'), '500');
      const 공격값 = await verify.element('[용비늘 갑옷] 공격이 0 으로 표시된다', 'item:용비늘 갑옷', Number(값꺼내기([줄], '공격') ?? Number.NaN), 0);
      const 방어값 = await verify.element('[용비늘 갑옷] 방어가 0.25 로 표시된다', 'item:용비늘 갑옷', Number(값꺼내기([줄], '방어') ?? Number.NaN), 0.25);
      const 골드값 = await verify.element('[용비늘 갑옷] 골드획득이 0 으로 표시된다', 'item:용비늘 갑옷', Number(값꺼내기([줄], '골드획득') ?? Number.NaN), 0);
      const 경험치값 = await verify.element('[용비늘 갑옷] 경험치획득이 0 으로 표시된다', 'item:용비늘 갑옷', Number(값꺼내기([줄], '경험치획득') ?? Number.NaN), 0);
      const 설명 = await verify.element('[용비늘 갑옷] 설명이 "받는 피해 -25% · 보스 처치 보상" 으로 표시된다', 'item:용비늘 갑옷', 줄.split(' 설명=')[1] ?? '', '받는 피해 -25% · 보스 처치 보상');
      await verify('[용비늘 갑옷] 줄의 분류 · 등급 · 상점가 · 판매가 · 효과 · 설명이 아이템 표 값과 같게 표시된다', 분류 && 등급 && 상점가 && 판매가 && 공격값 && 방어값 && 골드값 && 경험치값 && 설명, true);
    });
  });
});
